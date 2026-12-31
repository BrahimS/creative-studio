import type { LayerMeta } from './layer';
import type { Brush } from './brush';

export const DOCUMENT_VERSION = 1;
export const PROJECT_FILE_EXT = '.csproj.json';

/** Firestore metadata document: users/{uid}/artworks/{artworkId} */
export interface ArtworkMeta {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  storagePath: string;
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  createdAt: number;
  updatedAt: number;
  isFavorite: boolean;
  tags: string[];
  documentVersion: number;
  /** Incremented locally on each save; used for conflict detection. */
  revision: number;
  syncStatus: 'synced' | 'pending' | 'conflict';
}

export interface NewArtworkInput {
  title: string;
  width: number;
  height: number;
  backgroundColor: string;
}

/** Native project bundle stored in IndexedDB / Firebase Storage. */
export interface ArtworkProject {
  version: number;
  id: string;
  title: string;
  description: string;
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  layers: LayerMeta[];
  /** layerId -> PNG data URL of the layer bitmap. */
  layerData: Record<string, string>;
  brushes: Brush[];
  revision: number;
  updatedAt: number;
}

export type SyncState = 'offline' | 'synced' | 'saving' | 'pending' | 'conflict' | 'error';
