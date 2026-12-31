import {
  doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, getDocs, query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { UserProfile, UserPreferences } from '../types/user';
import { defaultPreferences } from '../types/user';
import type { ArtworkMeta } from '../types/artwork';
import type { Brush } from '../types/brush';
import type { Palette } from '../types/layer';
import type { User } from 'firebase/auth';

function requireDb() {
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

const usersCol = () => collection(requireDb(), 'users');
const artworksCol = (uid: string) => collection(requireDb(), 'users', uid, 'artworks');
const brushesCol = (uid: string) => collection(requireDb(), 'users', uid, 'brushes');
const palettesCol = (uid: string) => collection(requireDb(), 'users', uid, 'palettes');

export const firestoreService = {
  async ensureUserProfile(user: User): Promise<UserProfile> {
    const ref = doc(usersCol(), user.uid);
    const snap = await getDoc(ref);
    const now = Date.now();
    if (snap.exists()) {
      await updateDoc(ref, { lastLoginAt: now });
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: user.displayName ?? '',
      email: user.email ?? '',
      photoURL: user.photoURL,
      createdAt: now,
      updatedAt: now,
      preferences: defaultPreferences,
      subscriptionPlan: 'free',
      lastLoginAt: now,
    };
    await setDoc(ref, profile);
    return profile;
  },

  async updatePreferences(uid: string, preferences: Partial<UserPreferences>) {
    const ref = doc(usersCol(), uid);
    await updateDoc(ref, { preferences, updatedAt: Date.now() });
  },

  async upsertArtworkMeta(uid: string, meta: ArtworkMeta) {
    const ref = doc(artworksCol(uid), meta.id);
    await setDoc(ref, { ...meta, serverUpdatedAt: serverTimestamp() });
  },

  async getArtworkMeta(uid: string, artworkId: string): Promise<ArtworkMeta | null> {
    const snap = await getDoc(doc(artworksCol(uid), artworkId));
    return snap.exists() ? (snap.data() as ArtworkMeta) : null;
  },

  async listArtworks(uid: string): Promise<ArtworkMeta[]> {
    const q = query(artworksCol(uid), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ArtworkMeta);
  },

  async deleteArtworkMeta(uid: string, artworkId: string) {
    await deleteDoc(doc(artworksCol(uid), artworkId));
  },

  async saveBrush(uid: string, brush: Brush) {
    await setDoc(doc(brushesCol(uid), brush.id), brush);
  },
  async listBrushes(uid: string): Promise<Brush[]> {
    const snap = await getDocs(brushesCol(uid));
    return snap.docs.map((d) => d.data() as Brush);
  },
  async deleteBrush(uid: string, brushId: string) {
    await deleteDoc(doc(brushesCol(uid), brushId));
  },

  async savePalette(uid: string, palette: Palette) {
    await setDoc(doc(palettesCol(uid), palette.id), palette);
  },
  async listPalettes(uid: string): Promise<Palette[]> {
    const snap = await getDocs(palettesCol(uid));
    return snap.docs.map((d) => d.data() as Palette);
  },
  async deletePalette(uid: string, paletteId: string) {
    await deleteDoc(doc(palettesCol(uid), paletteId));
  },
};
