import { openDB, type IDBPDatabase } from 'idb';
import type { ArtworkMeta, ArtworkProject } from '../types/artwork';

const DB_NAME = 'creative-studio';
const DB_VERSION = 1;

export interface PendingOp {
  id?: number;
  artworkId: string;
  uid: string;
  kind: 'save' | 'delete';
  queuedAt: number;
}

interface LocalArtwork {
  meta: ArtworkMeta;
  project: ArtworkProject;
  /** data URL thumbnail stored locally */
  thumbnail: string | null;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('artworks', { keyPath: 'meta.id' });
      db.createObjectStore('meta', { keyPath: 'uid' });
      const ops = db.createObjectStore('pendingOps', { keyPath: 'id', autoIncrement: true });
      ops.createIndex('by-artwork', 'artworkId');
    },
  });
  return dbPromise;
}

export const localDb = {
  async saveArtwork(meta: ArtworkMeta, project: ArtworkProject, thumbnail: string | null) {
    const record: LocalArtwork = { meta, project, thumbnail };
    await (await getDb()).put('artworks', record);
  },

  async getArtwork(id: string): Promise<LocalArtwork | undefined> {
    return (await getDb()).get('artworks', id);
  },

  async listArtworks(): Promise<LocalArtwork[]> {
    return (await getDb()).getAll('artworks');
  },

  async deleteArtwork(id: string) {
    await (await getDb()).delete('artworks', id);
  },

  async queueOp(op: PendingOp) {
    await (await getDb()).add('pendingOps', op);
  },

  async getPendingOps(uid: string): Promise<PendingOp[]> {
    const all: PendingOp[] = await (await getDb()).getAll('pendingOps');
    return all.filter((o) => o.uid === uid).sort((a, b) => a.queuedAt - b.queuedAt);
  },

  async removePendingOp(id: number) {
    await (await getDb()).delete('pendingOps', id);
  },

  async clearPendingForArtwork(artworkId: string) {
    const db = await getDb();
    const keys = await db.getAllKeysFromIndex('pendingOps', 'by-artwork', artworkId);
    const tx = db.transaction('pendingOps', 'readwrite');
    for (const k of keys) await tx.store.delete(k);
    await tx.done;
  },
};
