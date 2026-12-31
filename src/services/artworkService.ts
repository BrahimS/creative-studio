import { firestoreService } from './firestoreService';
import { storageService, paths } from './storageService';
import { localDb } from './localDb';
import { firebaseConfigured } from './firebase';
import {
  DOCUMENT_VERSION,
  type ArtworkMeta,
  type ArtworkProject,
  type NewArtworkInput,
} from '../types/artwork';
import { defaultBrushes } from '../types/brush';

export function createId(): string {
  return crypto.randomUUID();
}

function newProject(input: NewArtworkInput): { meta: ArtworkMeta; project: ArtworkProject } {
  const now = Date.now();
  const id = createId();
  const layerId = createId();
  const meta: ArtworkMeta = {
    id,
    title: input.title,
    description: '',
    thumbnailUrl: '',
    storagePath: '',
    canvasWidth: input.width,
    canvasHeight: input.height,
    backgroundColor: input.backgroundColor,
    createdAt: now,
    updatedAt: now,
    isFavorite: false,
    tags: [],
    documentVersion: DOCUMENT_VERSION,
    revision: 1,
    syncStatus: 'pending',
  };
  const project: ArtworkProject = {
    version: DOCUMENT_VERSION,
    id,
    title: input.title,
    description: '',
    canvasWidth: input.width,
    canvasHeight: input.height,
    backgroundColor: input.backgroundColor,
    layers: [{ id: layerId, name: 'Layer 1', visible: true, opacity: 1, blendMode: 'source-over', locked: false }],
    layerData: {},
    brushes: defaultBrushes,
    revision: 1,
    updatedAt: now,
  };
  return { meta, project };
}

export const artworkService = {
  async createArtwork(uid: string, input: NewArtworkInput) {
    const { meta, project } = newProject(input);
    await localDb.saveArtwork(meta, project, null);
    await localDb.queueOp({ artworkId: meta.id, uid, kind: 'save', queuedAt: Date.now() });
    return { meta, project };
  },

  /** Persist locally and mark pending sync. Never throws on offline. */
  async saveLocal(uid: string, meta: ArtworkMeta, project: ArtworkProject, thumbnail: string | null) {
    const now = Date.now();
    const next: ArtworkMeta = { ...meta, updatedAt: now, revision: meta.revision + 1, syncStatus: 'pending' };
    const nextProject: ArtworkProject = { ...project, revision: next.revision, updatedAt: now };
    await localDb.saveArtwork(next, nextProject, thumbnail);
    await localDb.queueOp({ artworkId: meta.id, uid, kind: 'save', queuedAt: now });
    return { meta: next, project: nextProject };
  },

  async loadLocal(artworkId: string) {
    return localDb.getArtwork(artworkId);
  },

  async listLocal() {
    return localDb.listArtworks();
  },

  /**
   * Push a pending artwork to the cloud.
   * Conflict detection: if the remote meta has a newer updatedAt than our
   * base, we surface 'conflict' instead of silently overwriting.
   */
  async syncArtwork(
    uid: string,
    meta: ArtworkMeta,
    project: ArtworkProject,
    thumbnailBlob: Blob | null,
    onProgress?: (pct: number) => void,
  ): Promise<'synced' | 'conflict'> {
    if (!firebaseConfigured || !navigator.onLine) return 'pending' as never;

    const remote = await firestoreService.getArtworkMeta(uid, meta.id).catch(() => null);
    if (remote && remote.revision > meta.revision && remote.updatedAt > meta.updatedAt) {
      const conflicted: ArtworkMeta = { ...meta, syncStatus: 'conflict' };
      await localDb.saveArtwork(conflicted, project, null);
      return 'conflict';
    }

    const storagePath = paths.artworkFile(uid, meta.id);
    await storageService.uploadArtwork(uid, meta.id, JSON.stringify(project), onProgress);
    let thumbnailUrl = meta.thumbnailUrl;
    if (thumbnailBlob) {
      thumbnailUrl = await storageService.uploadThumbnail(uid, meta.id, thumbnailBlob);
    }
    const synced: ArtworkMeta = { ...meta, storagePath, thumbnailUrl, syncStatus: 'synced' };
    await firestoreService.upsertArtworkMeta(uid, synced);
    await localDb.saveArtwork(synced, project, null);
    return 'synced';
  },

  /** Replay queued ops for the user after reconnecting. */
  async flushPendingOps(uid: string, onProgress?: (id: string, pct: number) => void) {
    const ops = await localDb.getPendingOps(uid);
    for (const op of ops) {
      try {
        if (op.kind === 'delete') {
          if (firebaseConfigured && navigator.onLine) {
            await firestoreService.deleteArtworkMeta(uid, op.artworkId);
            await storageService.deleteArtworkFiles(uid, op.artworkId);
          }
        } else {
          const record = await localDb.getArtwork(op.artworkId);
          if (record && firebaseConfigured && navigator.onLine) {
            const thumbBlob = record.thumbnail
              ? await (await fetch(record.thumbnail)).blob()
              : null;
            await this.syncArtwork(uid, record.meta, record.project, thumbBlob,
              (pct) => onProgress?.(op.artworkId, pct));
          }
        }
        if (op.id != null) await localDb.removePendingOp(op.id);
      } catch {
        return; // keep remaining ops queued for next attempt
      }
    }
  },

  async deleteArtwork(uid: string, artworkId: string) {
    await localDb.deleteArtwork(artworkId);
    await localDb.clearPendingForArtwork(artworkId);
    if (firebaseConfigured && navigator.onLine) {
      await Promise.allSettled([
        firestoreService.deleteArtworkMeta(uid, artworkId),
        storageService.deleteArtworkFiles(uid, artworkId),
      ]);
    } else {
      await localDb.queueOp({ artworkId, uid, kind: 'delete', queuedAt: Date.now() });
    }
  },

  /** Pull cloud artwork into local cache (first open on a new device). */
  async pullFromCloud(uid: string, artworkId: string) {
    const meta = await firestoreService.getArtworkMeta(uid, artworkId);
    if (!meta) return null;
    const json = await storageService.downloadArtwork(uid, artworkId);
    const project = JSON.parse(json) as ArtworkProject;
    await localDb.saveArtwork(meta, project, null);
    return { meta, project };
  },

  async mergeCloudList(uid: string) {
    if (!firebaseConfigured || !navigator.onLine) return;
    const remote = await firestoreService.listArtworks(uid);
    for (const meta of remote) {
      const local = await localDb.getArtwork(meta.id);
      if (!local || (meta.revision > local.meta.revision && meta.syncStatus === 'synced')) {
        // metadata only; full project pulled lazily on open
        await localDb.saveArtwork(meta, local?.project ?? ({} as ArtworkProject), local?.thumbnail ?? null);
      }
    }
  },
};
