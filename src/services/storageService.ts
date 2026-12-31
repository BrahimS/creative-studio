import {
  ref, uploadBytesResumable, uploadBytes, getDownloadURL,
  deleteObject, getBlob,
} from 'firebase/storage';
import { storage } from './firebase';
import { PROJECT_FILE_EXT } from '../types/artwork';

function requireStorage() {
  if (!storage) throw new Error('Firebase Storage is not configured.');
  return storage;
}

export const paths = {
  artworkFile: (uid: string, artworkId: string) => `users/${uid}/artworks/${artworkId}/project${PROJECT_FILE_EXT}`,
  artworkThumb: (uid: string, artworkId: string) => `users/${uid}/artworks/${artworkId}/thumb.webp`,
  referenceImage: (uid: string, name: string) => `users/${uid}/references/${name}`,
  brushTexture: (uid: string, name: string) => `users/${uid}/brush-textures/${name}`,
  avatar: (uid: string) => `users/${uid}/profile/avatar`,
};

export const storageService = {
  /** Upload a project bundle with progress callback. Returns download URL. */
  uploadArtwork(
    uid: string,
    artworkId: string,
    projectJson: string,
    onProgress?: (pct: number) => void,
  ): Promise<string> {
    const path = paths.artworkFile(uid, artworkId);
    const task = uploadBytesResumable(
      ref(requireStorage(), path),
      new Blob([projectJson], { type: 'application/json' }),
      { contentType: 'application/json' },
    );
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (s) => onProgress?.(s.totalBytes ? Math.round((s.bytesTransferred / s.totalBytes) * 100) : 0),
        reject,
        () => getDownloadURL(task.snapshot.ref).then(resolve).catch(reject),
      );
    });
  },

  async uploadThumbnail(uid: string, artworkId: string, blob: Blob): Promise<string> {
    const r = ref(requireStorage(), paths.artworkThumb(uid, artworkId));
    await uploadBytes(r, blob, { contentType: 'image/webp' });
    return getDownloadURL(r);
  },

  async downloadArtwork(uid: string, artworkId: string): Promise<string> {
    const blob = await getBlob(ref(requireStorage(), paths.artworkFile(uid, artworkId)));
    return blob.text();
  },

  async deleteArtworkFiles(uid: string, artworkId: string) {
    const s = requireStorage();
    for (const p of [paths.artworkFile(uid, artworkId), paths.artworkThumb(uid, artworkId)]) {
      try { await deleteObject(ref(s, p)); } catch { /* file may not exist */ }
    }
  },

  async uploadAvatar(uid: string, file: File): Promise<string> {
    const r = ref(requireStorage(), paths.avatar(uid));
    await uploadBytes(r, file, { contentType: file.type });
    return getDownloadURL(r);
  },
};
