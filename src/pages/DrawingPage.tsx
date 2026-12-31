import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { DrawingEngine } from '../components/canvas/engine';
import { DrawingCanvas } from '../components/canvas/DrawingCanvas';
import { BrushPanel } from '../components/brushes/BrushPanel';
import { LayersPanel } from '../components/layers/LayersPanel';
import { ColorPicker } from '../components/panels/ColorPicker';
import { SyncBadge } from '../components/panels/SyncBadge';
import { Divider, Panel, Toolbar, ToolbarSpacer } from '../components/panels/Panel';
import { Button, IconButton } from '../components/common/Button';
import { FullPageSpinner, Spinner } from '../components/common/Spinner';
import { useDrawingStore } from '../store/drawingStore';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { artworkService } from '../services/artworkService';
import { localDb } from '../services/localDb';
import { jpegToPdf, downloadBlob } from '../services/exportService';
import { lightTheme } from '../styles/theme';
import type { ArtworkProject } from '../types/artwork';
import { DOCUMENT_VERSION } from '../types/artwork';

const Layout = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
`;

const Workspace = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
`;

const CanvasArea = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;

// On narrow screens panels dock over the canvas as slide-in drawers.
const Dock = styled.div<{ $side: 'left' | 'right'; $open: boolean }>`
  display: contents;
  @media (max-width: ${({ theme }) => theme.breakpoints.tablet}) {
    display: block;
    position: absolute;
    top: 0;
    bottom: 0;
    ${({ $side }) => $side}: 0;
    z-index: ${({ theme }) => theme.zIndex.overlay};
    transform: translateX(${({ $side, $open }) => ($open ? '0' : $side === 'left' ? '-105%' : '105%')});
    transition: transform ${({ theme }) => theme.transitions.normal};
    box-shadow: ${({ $open, theme }) => ($open ? theme.shadows.lg : 'none')};
    & > * { height: 100%; }
  }
`;

const TitleInput = styled.input`
  background: transparent;
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radii.md};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  padding: ${({ theme }) => `${theme.spacing(1)} ${theme.spacing(2)}`};
  width: 180px;
  &:hover, &:focus { border-color: ${({ theme }) => theme.colors.border}; outline: none; }
`;

const AUTOSAVE_MS = 2500;

export default function DrawingPage() {
  const { artworkId } = useParams<{ artworkId: string }>();
  const { user } = useAuth();
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const store = useDrawingStore;
  const { canUndo, canRedo, dirty, zoom, tool, setTool } = useDrawingStore();

  const [engine, setEngine] = useState<DrawingEngine | null>(null);
  const [loading, setLoading] = useState(true);
  const narrow = () => window.matchMedia(`(max-width: ${lightTheme.breakpoints.tablet})`).matches;
  const [brushesOpen, setBrushesOpen] = useState(() => !narrow());
  const [layersOpen, setLayersOpen] = useState(() => !narrow());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const pendingSave = useRef(false);
  const persistRef = useRef<() => Promise<void>>(async () => {});

  // --- Load project ---
  useEffect(() => {
    if (!artworkId) return;
    let cancelled = false;
    (async () => {
      let record = await localDb.getArtwork(artworkId);
      if ((!record?.project?.layers) && user && online) {
        try {
          const pulled = await artworkService.pullFromCloud(user.uid, artworkId);
          record = pulled ? await localDb.getArtwork(artworkId) : record;
        } catch { /* fall through */ }
      }
      if (cancelled) return;
      if (!record?.project?.layers) {
        navigate('/dashboard');
        return;
      }
      const eng = new DrawingEngine(record.project.canvasWidth, record.project.canvasHeight);
      await eng.loadLayerData(record.project.layerData ?? {});
      eng.onHistoryChange = () => {
        const s = useDrawingStore.getState();
        const f = eng.historyFlags(s.activeLayerId);
        s.setHistoryFlags(f.canUndo, f.canRedo);
      };
      useDrawingStore.getState().loadProject(record.meta, record.project);
      if (!cancelled) {
        setEngine(eng);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artworkId, user]);

  // --- Save pipeline (debounced, non-blocking) ---
  const persist = useCallback(async () => {
    if (!engine || !user || savingRef.current) { pendingSave.current = true; return; }
    savingRef.current = true;
    pendingSave.current = false;
    const s = store.getState();
    if (!s.meta) { savingRef.current = false; return; }
    s.setSyncState('saving');
    try {
      const project: ArtworkProject = {
        version: DOCUMENT_VERSION,
        id: s.meta.id,
        title: s.meta.title,
        description: s.meta.description,
        canvasWidth: s.meta.canvasWidth,
        canvasHeight: s.meta.canvasHeight,
        backgroundColor: s.backgroundColor,
        layers: s.layers,
        layerData: engine.serializeLayers(s.layers),
        brushes: s.brushes,
        revision: s.meta.revision + 1,
        updatedAt: Date.now(),
      };
      const thumbBlob = await engine.thumbnail(s.layers, s.backgroundColor);
      const thumbUrl = thumbBlob ? await blobToDataUrl(thumbBlob) : null;
      const { meta, project: saved } = await artworkService.saveLocal(user.uid, s.meta, project, thumbUrl);
      s.markSaved(meta);
      if (navigator.onLine) {
        const result = await artworkService.syncArtwork(user.uid, meta, saved, thumbBlob,
          (pct) => store.getState().setUploadProgress(pct));
        store.getState().setUploadProgress(null);
        store.getState().setSyncState(result === 'conflict' ? 'conflict' : 'synced');
        if (result === 'synced') {
          const fresh = await localDb.getArtwork(meta.id);
          if (fresh) store.getState().markSaved(fresh.meta);
        }
        await artworkService.flushPendingOps(user.uid);
      } else {
        store.getState().setSyncState('pending');
      }
    } catch {
      store.getState().setSyncState(navigator.onLine ? 'error' : 'pending');
    } finally {
      savingRef.current = false;
      if (pendingSave.current) void persistRef.current();
    }
  }, [engine, user, store]);
  useEffect(() => { persistRef.current = persist; }, [persist]);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void persist(), AUTOSAVE_MS);
  }, [persist]);

  // Autosave when dirty flag flips on; also periodic flush.
  useEffect(() => {
    if (dirty) scheduleSave();
  }, [dirty, scheduleSave]);

  // Flush pending ops when connectivity returns.
  useEffect(() => {
    if (online && user) {
      void persist();
      artworkService.flushPendingOps(user.uid).catch(() => {});
    }
  }, [online, user, persist]);

  // Save on tab close.
  useEffect(() => {
    const handler = () => {
      if (saveTimer.current) { clearTimeout(saveTimer.current); void persist(); }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [persist]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const s = store.getState();
      if (e.key === 'z' && !e.shiftKey && engine && s.activeLayerId) {
        e.preventDefault();
        engine.undo(s.activeLayerId); s.markDirty(); store.setState({});
      } else if ((e.key === 'y' || (e.key === 'z' && e.shiftKey)) && engine && s.activeLayerId) {
        e.preventDefault();
        engine.redo(s.activeLayerId); s.markDirty(); store.setState({});
      } else if (e.key === 's') {
        e.preventDefault();
        void persist();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine, persist, store]);

  const doUndo = () => {
    const s = store.getState();
    if (engine && s.activeLayerId && engine.undo(s.activeLayerId)) { s.markDirty(); store.setState({}); }
  };
  const doRedo = () => {
    const s = store.getState();
    if (engine && s.activeLayerId && engine.redo(s.activeLayerId)) { s.markDirty(); store.setState({}); }
  };

  const exportAs = async (fmt: 'png' | 'jpeg' | 'webp' | 'pdf') => {
    if (!engine) return;
    const s = store.getState();
    const name = `${s.meta?.title ?? 'artwork'}.${fmt === 'jpeg' ? 'jpg' : fmt}`;
    if (fmt === 'pdf') {
      const jpg = await engine.exportBlob(s.layers, s.backgroundColor, 'jpeg');
      if (!jpg) return;
      const pdf = jpegToPdf(new Uint8Array(await jpg.arrayBuffer()), engine.width, engine.height);
      downloadBlob(new Blob([pdf.buffer as ArrayBuffer], { type: 'application/pdf' }), name);
      return;
    }
    const blob = await engine.exportBlob(s.layers, s.backgroundColor, fmt);
    if (blob) downloadBlob(blob, name);
  };

  if (loading || !engine) return <FullPageSpinner><Spinner $size={32} /></FullPageSpinner>;

  return (
    <Layout>
      <Toolbar>
        <Button $variant="ghost" $size="sm" onClick={() => { void persist(); navigate('/dashboard'); }}>← Back</Button>
        <Divider />
        <TitleInput value={useDrawingStore.getState().meta?.title ?? ''}
          onChange={(e) => store.getState().setTitle(e.target.value)} aria-label="Title" />
        <Divider />
        <IconButton title="Undo (⌘Z)" disabled={!canUndo} onClick={doUndo}>↶</IconButton>
        <IconButton title="Redo (⌘⇧Z)" disabled={!canRedo} onClick={doRedo}>↷</IconButton>
        <Divider />
        <IconButton title="Brush" $active={tool === 'brush'} onClick={() => setTool('brush')}>✏</IconButton>
        <IconButton title="Pan" $active={tool === 'pan'} onClick={() => setTool('pan')}>✋</IconButton>
        <Divider />
        <ColorPicker />
        <ToolbarSpacer />
        <IconButton title="Zoom out" onClick={() => store.getState().setZoom(zoom / 1.25)}>−</IconButton>
        <span style={{ fontSize: 12, minWidth: 40, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
        <IconButton title="Zoom in" onClick={() => store.getState().setZoom(zoom * 1.25)}>＋</IconButton>
        <IconButton title="Fit" onClick={() => { store.getState().setZoom(1); store.getState().setPan({ x: 40, y: 40 }); }}>⤢</IconButton>
        <Divider />
        <SyncBadge />
        <IconButton title="Brushes panel" $active={brushesOpen} onClick={() => setBrushesOpen((v) => !v)}>🖌</IconButton>
        <IconButton title="Layers panel" $active={layersOpen} onClick={() => setLayersOpen((v) => !v)}>▤</IconButton>
        <Button $variant="secondary" $size="sm" onClick={() => void persist()}>Save</Button>
        <ExportMenu onExport={exportAs} />
      </Toolbar>
      <Workspace>
        <Dock $side="left" $open={brushesOpen}><BrushPanel /></Dock>
        <CanvasArea>
          <DrawingCanvas engine={engine} onStrokeEnd={scheduleSave} />
        </CanvasArea>
        <Dock $side="right" $open={layersOpen}><LayersPanel /></Dock>
      </Workspace>
    </Layout>
  );
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((r) => {
    const fr = new FileReader();
    fr.onload = () => r(fr.result as string);
    fr.readAsDataURL(blob);
  });
}

function ExportMenu({ onExport }: { onExport: (f: 'png' | 'jpeg' | 'webp' | 'pdf') => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <Button $size="sm" onClick={() => setOpen((v) => !v)}>Export ▾</Button>
      {open && (
        <Panel style={{ position: 'absolute', right: 0, top: '110%', width: 140, zIndex: 100 }}>
          {(['png', 'jpeg', 'webp', 'pdf'] as const).map((f) => (
            <Button key={f} $variant="ghost" $size="sm" style={{ justifyContent: 'flex-start' }}
              onClick={() => { setOpen(false); void onExport(f); }}>
              {f.toUpperCase()}
            </Button>
          ))}
        </Panel>
      )}
    </div>
  );
}
