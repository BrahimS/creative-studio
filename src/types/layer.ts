export type BlendMode =
  | 'source-over' | 'multiply' | 'screen' | 'overlay'
  | 'darken' | 'lighten' | 'soft-light' | 'hard-light'
  | 'difference' | 'exclusion' | 'color-dodge' | 'color-burn';

export interface LayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  locked: boolean;
}

export interface Palette {
  id: string;
  name: string;
  colors: string[];
  createdAt: number;
  updatedAt: number;
}
