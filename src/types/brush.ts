export type BrushCategory = 'pencil' | 'ink' | 'paint' | 'airbrush' | 'eraser' | 'custom';

export interface PressureSettings {
  sizeEnabled: boolean;
  opacityEnabled: boolean;
  minSizeRatio: number; // 0..1 multiplier at zero pressure
  minOpacityRatio: number;
}

export interface Brush {
  id: string;
  name: string;
  category: BrushCategory;
  size: number; // px diameter
  opacity: number; // 0..1
  flow: number; // 0..1 build-up per stamp
  hardness: number; // 0..1 edge softness
  spacing: number; // fraction of size between stamps
  texture: string | null; // storage path or null
  color: string;
  pressureSettings: PressureSettings;
  createdAt: number;
  updatedAt: number;
}

export const defaultPressureSettings: PressureSettings = {
  sizeEnabled: true,
  opacityEnabled: true,
  minSizeRatio: 0.25,
  minOpacityRatio: 0.35,
};

export const defaultBrushes: Brush[] = [
  {
    id: 'pencil', name: 'Pencil', category: 'pencil',
    size: 4, opacity: 0.9, flow: 0.6, hardness: 0.9, spacing: 0.12,
    texture: null, color: '#1a1d23',
    pressureSettings: { ...defaultPressureSettings },
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'ink-pen', name: 'Ink Pen', category: 'ink',
    size: 8, opacity: 1, flow: 1, hardness: 1, spacing: 0.08,
    texture: null, color: '#1a1d23',
    pressureSettings: { ...defaultPressureSettings, minSizeRatio: 0.4 },
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'paint', name: 'Paint Brush', category: 'paint',
    size: 24, opacity: 0.85, flow: 0.5, hardness: 0.65, spacing: 0.1,
    texture: null, color: '#4f46e5',
    pressureSettings: { ...defaultPressureSettings },
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'airbrush', name: 'Airbrush', category: 'airbrush',
    size: 64, opacity: 0.4, flow: 0.15, hardness: 0.1, spacing: 0.06,
    texture: null, color: '#0ea5e9',
    pressureSettings: { ...defaultPressureSettings },
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'eraser', name: 'Eraser', category: 'eraser',
    size: 32, opacity: 1, flow: 1, hardness: 0.8, spacing: 0.1,
    texture: null, color: '#ffffff',
    pressureSettings: { ...defaultPressureSettings, opacityEnabled: false },
    createdAt: 0, updatedAt: 0,
  },
];
