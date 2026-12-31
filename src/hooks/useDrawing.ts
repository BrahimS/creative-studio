import { useDrawingStore } from '../store/drawingStore';

/** Convenience accessor for drawing workspace state/actions. */
export function useDrawing() {
  return useDrawingStore();
}
