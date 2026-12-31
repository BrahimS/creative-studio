import type { Brush } from '../../types/brush';
import type { LayerMeta } from '../../types/layer';

const UNDO_LIMIT = 30;

interface Stamp {
  x: number; y: number; pressure: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Canvas 2D drawing engine. Owns one offscreen canvas per layer and
 * composites them onto a display canvas honoring visibility, opacity
 * and blend modes.
 */
export class DrawingEngine {
  readonly width: number;
  readonly height: number;
  private layerCanvases = new Map<string, HTMLCanvasElement>();
  private stampCanvas: HTMLCanvasElement;
  private lastPoint: Stamp | null = null;
  private spacingDebt = 0;
  private undoStack = new Map<string, ImageData[]>();
  private redoStack = new Map<string, ImageData[]>();
  onHistoryChange?: () => void;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.stampCanvas = document.createElement('canvas');
  }

  ensureLayer(id: string): CanvasRenderingContext2D {
    let c = this.layerCanvases.get(id);
    if (!c) {
      c = document.createElement('canvas');
      c.width = this.width;
      c.height = this.height;
      this.layerCanvases.set(id, c);
    }
    return c.getContext('2d')!;
  }

  removeLayer(id: string) {
    this.layerCanvases.delete(id);
    this.undoStack.delete(id);
    this.redoStack.delete(id);
  }

  clearLayer(id: string) {
    const ctx = this.ensureLayer(id);
    ctx.clearRect(0, 0, this.width, this.height);
  }

  /** Snapshot the active layer so the stroke can be undone. */
  private snapshot(layerId: string) {
    const ctx = this.ensureLayer(layerId);
    const snap = ctx.getImageData(0, 0, this.width, this.height);
    const stack = this.undoStack.get(layerId) ?? [];
    stack.push(snap);
    if (stack.length > UNDO_LIMIT) stack.shift();
    this.undoStack.set(layerId, stack);
    this.redoStack.set(layerId, []);
    this.onHistoryChange?.();
  }

  undo(layerId: string): boolean {
    const stack = this.undoStack.get(layerId);
    if (!stack?.length) return false;
    const ctx = this.ensureLayer(layerId);
    const redo = this.redoStack.get(layerId) ?? [];
    redo.push(ctx.getImageData(0, 0, this.width, this.height));
    this.redoStack.set(layerId, redo);
    ctx.putImageData(stack.pop()!, 0, 0);
    this.onHistoryChange?.();
    return true;
  }

  redo(layerId: string): boolean {
    const stack = this.redoStack.get(layerId);
    if (!stack?.length) return false;
    const ctx = this.ensureLayer(layerId);
    const undoS = this.undoStack.get(layerId) ?? [];
    undoS.push(ctx.getImageData(0, 0, this.width, this.height));
    this.undoStack.set(layerId, undoS);
    ctx.putImageData(stack.pop()!, 0, 0);
    this.onHistoryChange?.();
    return true;
  }

  historyFlags(layerId: string | null) {
    return {
      canUndo: layerId ? (this.undoStack.get(layerId)?.length ?? 0) > 0 : false,
      canRedo: layerId ? (this.redoStack.get(layerId)?.length ?? 0) > 0 : false,
    };
  }

  private buildStamp(brush: Brush, size: number, alpha: number) {
    const d = Math.max(1, Math.ceil(size));
    this.stampCanvas.width = d;
    this.stampCanvas.height = d;
    const ctx = this.stampCanvas.getContext('2d')!;
    const [r, g, b] = hexToRgb(brush.category === 'eraser' ? '#000000' : brush.color);
    const radius = d / 2;
    const grad = ctx.createRadialGradient(radius, radius, radius * brush.hardness * 0.99, radius, radius, radius);
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, d, d);
  }

  beginStroke(layerId: string) {
    this.snapshot(layerId);
    this.lastPoint = null;
    this.spacingDebt = 0;
  }

  private stampTo(ctx: CanvasRenderingContext2D, brush: Brush, p: Stamp) {
    const ps = brush.pressureSettings;
    const sizeMul = ps.sizeEnabled ? ps.minSizeRatio + (1 - ps.minSizeRatio) * p.pressure : 1;
    const opMul = ps.opacityEnabled ? ps.minOpacityRatio + (1 - ps.minOpacityRatio) * p.pressure : 1;
    const size = brush.size * sizeMul;
    this.buildStamp(brush, size, brush.opacity * brush.flow * opMul);
    ctx.drawImage(this.stampCanvas, p.x - size / 2, p.y - size / 2, size, size);
  }

  /** Continue the active stroke through a new pointer sample. */
  strokeTo(layerId: string, brush: Brush, p: Stamp) {
    const ctx = this.ensureLayer(layerId);
    ctx.save();
    ctx.globalCompositeOperation = brush.category === 'eraser' ? 'destination-out' : 'source-over';
    const spacing = Math.max(0.5, brush.size * brush.spacing);
    if (!this.lastPoint) {
      this.stampTo(ctx, brush, p);
    } else {
      const dx = p.x - this.lastPoint.x;
      const dy = p.y - this.lastPoint.y;
      const dist = Math.hypot(dx, dy);
      if (dist + this.spacingDebt >= spacing) {
        let t = spacing - this.spacingDebt;
        while (t <= dist) {
          this.stampTo(ctx, brush, {
            x: this.lastPoint.x + (dx * t) / dist,
            y: this.lastPoint.y + (dy * t) / dist,
            pressure: this.lastPoint.pressure + (p.pressure - this.lastPoint.pressure) * (t / dist),
          });
          t += spacing;
        }
        this.spacingDebt = dist - (t - spacing);
      } else {
        this.spacingDebt += dist;
      }
    }
    this.lastPoint = p;
    ctx.restore();
  }

  endStroke() {
    this.lastPoint = null;
  }

  /** Composite all layers onto the target context. */
  render(
    ctx: CanvasRenderingContext2D,
    layers: LayerMeta[],
    opts: { background: string; zoom: number; pan: { x: number; y: number }; viewW: number; viewH: number },
  ) {
    const { background, zoom, pan, viewW, viewH } = opts;
    ctx.save();
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    for (const layer of layers) {
      if (!layer.visible) continue;
      const c = this.layerCanvases.get(layer.id);
      if (!c) continue;
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode as GlobalCompositeOperation;
      ctx.drawImage(c, 0, 0);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Flatten to a single canvas (export / thumbnail). */
  flatten(layers: LayerMeta[], background: string, scale = 1): HTMLCanvasElement {
    const out = document.createElement('canvas');
    out.width = Math.round(this.width * scale);
    out.height = Math.round(this.height * scale);
    const ctx = out.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    for (const layer of layers) {
      if (!layer.visible) continue;
      const c = this.layerCanvases.get(layer.id);
      if (!c) continue;
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode as GlobalCompositeOperation;
      ctx.drawImage(c, 0, 0);
    }
    return out;
  }

  thumbnail(layers: LayerMeta[], background: string): Promise<Blob | null> {
    const max = 320;
    const scale = Math.min(max / this.width, max / this.height, 1);
    const c = this.flatten(layers, background, scale);
    return new Promise((r) => c.toBlob(r, 'image/webp', 0.8));
  }

  /** Serialize layer bitmaps to data URLs for the project bundle. */
  serializeLayers(layers: LayerMeta[]): Record<string, string> {
    const data: Record<string, string> = {};
    for (const l of layers) {
      const c = this.layerCanvases.get(l.id);
      if (c) data[l.id] = c.toDataURL('image/png');
    }
    return data;
  }

  /** Restore layer bitmaps from a project bundle. */
  async loadLayerData(layerData: Record<string, string>): Promise<void> {
    await Promise.all(
      Object.entries(layerData).map(
        ([id, dataUrl]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.ensureLayer(id).drawImage(img, 0, 0);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = dataUrl;
          }),
      ),
    );
  }

  exportBlob(layers: LayerMeta[], background: string, type: 'png' | 'jpeg' | 'webp'): Promise<Blob | null> {
    return new Promise((r) =>
      this.flatten(layers, background).toBlob(r, `image/${type}`, type === 'png' ? undefined : 0.92),
    );
  }
}
