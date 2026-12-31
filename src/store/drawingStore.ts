import { create } from 'zustand';
import type { Brush } from '../types/brush';
import type { LayerMeta } from '../types/layer';
import type { ArtworkMeta, ArtworkProject, SyncState } from '../types/artwork';
import { defaultBrushes } from '../types/brush';

export type Tool = 'brush' | 'pan';

interface DrawingState {
  meta: ArtworkMeta | null;
  layers: LayerMeta[];
  activeLayerId: string | null;
  brushes: Brush[];
  activeBrushId: string;
  color: string;
  tool: Tool;
  zoom: number;
  pan: { x: number; y: number };
  backgroundColor: string;
  syncState: SyncState;
  lastSyncedAt: number | null;
  uploadProgress: number | null;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;

  loadProject: (meta: ArtworkMeta, project: ArtworkProject) => void;
  setTool: (t: Tool) => void;
  setActiveBrush: (id: string) => void;
  updateBrush: (id: string, patch: Partial<Brush>) => void;
  setColor: (c: string) => void;
  setZoom: (z: number) => void;
  setPan: (p: { x: number; y: number }) => void;
  addLayer: () => string;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, patch: Partial<LayerMeta>) => void;
  moveLayer: (id: string, dir: 1 | -1) => void;
  setActiveLayer: (id: string) => void;
  setSyncState: (s: SyncState) => void;
  setUploadProgress: (p: number | null) => void;
  markDirty: () => void;
  markSaved: (meta: ArtworkMeta) => void;
  setHistoryFlags: (canUndo: boolean, canRedo: boolean) => void;
  setTitle: (t: string) => void;
}

let layerCounter = 2;

export const useDrawingStore = create<DrawingState>((set, get) => ({
  meta: null,
  layers: [],
  activeLayerId: null,
  brushes: defaultBrushes,
  activeBrushId: 'paint',
  color: '#4f46e5',
  tool: 'brush',
  zoom: 1,
  pan: { x: 0, y: 0 },
  backgroundColor: '#ffffff',
  syncState: 'synced',
  lastSyncedAt: null,
  uploadProgress: null,
  dirty: false,
  canUndo: false,
  canRedo: false,

  loadProject: (meta, project) => {
    layerCounter = project.layers.length + 1;
    set({
      meta,
      layers: project.layers,
      activeLayerId: project.layers[project.layers.length - 1]?.id ?? null,
      brushes: project.brushes?.length ? project.brushes : defaultBrushes,
      activeBrushId: project.brushes?.[0]?.id ?? 'paint',
      backgroundColor: project.backgroundColor,
      zoom: 1, pan: { x: 0, y: 0 }, dirty: false,
      syncState: meta.syncStatus === 'pending' ? 'pending' : 'synced',
    });
  },

  setTool: (tool) => set({ tool }),
  setActiveBrush: (activeBrushId) => set({ activeBrushId }),
  updateBrush: (id, patch) =>
    set({ brushes: get().brushes.map((b) => (b.id === id ? { ...b, ...patch } : b)) }),
  setColor: (color) => {
    set({ color });
    const { activeBrushId } = get();
    get().updateBrush(activeBrushId, { color });
  },
  setZoom: (zoom) => set({ zoom: Math.min(8, Math.max(0.1, zoom)) }),
  setPan: (pan) => set({ pan }),

  addLayer: () => {
    const id = crypto.randomUUID();
    const layer: LayerMeta = {
      id, name: `Layer ${layerCounter++}`, visible: true,
      opacity: 1, blendMode: 'source-over', locked: false,
    };
    set({ layers: [...get().layers, layer], activeLayerId: id, dirty: true });
    return id;
  },

  removeLayer: (id) => {
    const layers = get().layers.filter((l) => l.id !== id);
    set({
      layers,
      activeLayerId: get().activeLayerId === id ? layers[layers.length - 1]?.id ?? null : get().activeLayerId,
      dirty: true,
    });
  },

  updateLayer: (id, patch) =>
    set({ layers: get().layers.map((l) => (l.id === id ? { ...l, ...patch } : l)), dirty: true }),

  moveLayer: (id, dir) => {
    const layers = [...get().layers];
    const i = layers.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= layers.length) return;
    [layers[i], layers[j]] = [layers[j], layers[i]];
    set({ layers, dirty: true });
  },

  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  setSyncState: (syncState) => set({ syncState }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
  markDirty: () => set({ dirty: true, syncState: 'pending' }),
  markSaved: (meta) => set({ meta, dirty: false, lastSyncedAt: Date.now(), syncState: meta.syncStatus === 'synced' ? 'synced' : 'pending' }),
  setHistoryFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),
  setTitle: (title) => {
    const meta = get().meta;
    if (meta) set({ meta: { ...meta, title }, dirty: true });
  },
}));
