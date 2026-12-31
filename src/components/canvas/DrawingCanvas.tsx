import { useEffect, useRef } from 'react';
import styled from 'styled-components';
import { useDrawingStore } from '../../store/drawingStore';
import type { DrawingEngine } from './engine';

const Viewport = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.canvasBg};
  touch-action: none;
`;

const Canvas = styled.canvas`
  position: absolute;
  inset: 0;
  cursor: crosshair;
`;

interface Props {
  engine: DrawingEngine;
  onStrokeEnd: () => void;
}

export function DrawingCanvas({ engine, onStrokeEnd }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const panning = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);

  const { tool } = useDrawingStore();
  const store = useDrawingStore;

  // Render loop — redraw whenever state changes (store subscribe).
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;

    const render = () => {
      const parent = canvas.parentElement!;
      const dpr = window.devicePixelRatio || 1;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = store.getState();
      engine.render(ctx, s.layers, {
        background: s.backgroundColor, zoom: s.zoom, pan: s.pan, viewW: w, viewH: h,
      });
      // canvas border
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.strokeRect(s.pan.x, s.pan.y, engine.width * s.zoom, engine.height * s.zoom);
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    };
    const unsub = store.subscribe(schedule);
    schedule();
    window.addEventListener('resize', schedule);
    return () => {
      unsub();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', schedule);
    };
  }, [engine, store]);

  const toCanvasPoint = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const { zoom: z, pan: p } = store.getState();
    return {
      x: (e.clientX - rect.left - p.x) / z,
      y: (e.clientY - rect.top - p.y) / z,
      pressure: e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    const s = store.getState();
    if (s.tool === 'pan' || e.button === 1) {
      panning.current = { startX: e.clientX, startY: e.clientY, panX: s.pan.x, panY: s.pan.y };
      return;
    }
    const layer = s.layers.find((l) => l.id === s.activeLayerId);
    if (!layer || layer.locked || !s.activeLayerId) return;
    drawing.current = true;
    engine.beginStroke(s.activeLayerId);
    engine.strokeTo(s.activeLayerId, s.brushes.find((b) => b.id === s.activeBrushId)!, toCanvasPoint(e));
    store.getState().markDirty();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (panning.current) {
      const s = store.getState();
      s.setPan({
        x: panning.current.panX + (e.clientX - panning.current.startX),
        y: panning.current.panY + (e.clientY - panning.current.startY),
      });
      return;
    }
    if (!drawing.current) return;
    const s = store.getState();
    const brush = s.brushes.find((b) => b.id === s.activeBrushId)!;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events) {
      const rect = canvasRef.current!.getBoundingClientRect();
      engine.strokeTo(s.activeLayerId!, brush, {
        x: (ev.clientX - rect.left - s.pan.x) / s.zoom,
        y: (ev.clientY - rect.top - s.pan.y) / s.zoom,
        pressure: ev.pressure > 0 ? ev.pressure : 0.5,
      });
    }
    // trigger a repaint without mutating store
    store.setState({});
  };

  const onPointerUp = () => {
    if (panning.current) { panning.current = null; return; }
    if (!drawing.current) return;
    drawing.current = false;
    engine.endStroke();
    const s = store.getState();
    const flags = engine.historyFlags(s.activeLayerId);
    s.setHistoryFlags(flags.canUndo, flags.canRedo);
    store.setState({});
    onStrokeEnd();
  };

  const onWheel = (e: React.WheelEvent) => {
    const s = store.getState();
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const nz = Math.min(8, Math.max(0.1, s.zoom * factor));
      s.setPan({ x: mx - ((mx - s.pan.x) / s.zoom) * nz, y: my - ((my - s.pan.y) / s.zoom) * nz });
      s.setZoom(nz);
    } else {
      s.setPan({ x: s.pan.x - e.deltaX, y: s.pan.y - e.deltaY });
    }
  };

  return (
    <Viewport>
      <Canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        style={{ cursor: tool === 'pan' ? 'grab' : 'crosshair' }}
      />
    </Viewport>
  );
}
