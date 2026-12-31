import styled from 'styled-components';
import { useDrawingStore } from '../../store/drawingStore';
import { Panel, PanelBody, PanelHeader, SliderLabel, SliderRow } from '../panels/Panel';
import { IconButton } from '../common/Button';
import { RangeInput, Select } from '../common/Input';
import type { BlendMode } from '../../types/layer';

const LayerRow = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(2)};
  padding: ${({ theme }) => `${theme.spacing(2)} ${theme.spacing(2)}`};
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ $active, theme }) => ($active ? theme.colors.primary : 'transparent')};
  background: ${({ $active, theme }) => ($active ? theme.colors.surfaceHover : 'transparent')};
  cursor: pointer;
`;

const LayerName = styled.span`
  flex: 1;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const RowActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing(1)};
  padding: ${({ theme }) => `${theme.spacing(2)} ${theme.spacing(4)}`};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;

const blendModes: BlendMode[] = [
  'source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
  'soft-light', 'hard-light', 'difference', 'exclusion', 'color-dodge', 'color-burn',
];

export function LayersPanel() {
  const { layers, activeLayerId, setActiveLayer, addLayer, removeLayer, updateLayer, moveLayer } =
    useDrawingStore();
  const active = layers.find((l) => l.id === activeLayerId);

  return (
    <Panel style={{ width: 280 }}>
      <PanelHeader>Layers</PanelHeader>
      <PanelBody>
        {[...layers].reverse().map((layer) => (
          <LayerRow key={layer.id} $active={layer.id === activeLayerId} onClick={() => setActiveLayer(layer.id)}>
            <IconButton
              style={{ width: 28, height: 28 }}
              onClick={(e) => { e.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }}
              title={layer.visible ? 'Hide' : 'Show'}
            >
              {layer.visible ? '●' : '○'}
            </IconButton>
            <LayerName>{layer.name}{layer.locked ? ' 🔒' : ''}</LayerName>
            <IconButton style={{ width: 28, height: 28 }} title="Move up"
              onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, 1); }}>↑</IconButton>
            <IconButton style={{ width: 28, height: 28 }} title="Move down"
              onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, -1); }}>↓</IconButton>
          </LayerRow>
        ))}
        {active && (
          <>
            <SliderRow>
              <SliderLabel><span>Opacity</span><span>{Math.round(active.opacity * 100)}%</span></SliderLabel>
              <RangeInput min={0} max={100} value={active.opacity * 100}
                onChange={(e) => updateLayer(active.id, { opacity: +e.target.value / 100 })} />
            </SliderRow>
            <SliderRow>
              <SliderLabel><span>Blend mode</span></SliderLabel>
              <Select value={active.blendMode}
                onChange={(e) => updateLayer(active.id, { blendMode: e.target.value as BlendMode })}>
                {blendModes.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </SliderRow>
          </>
        )}
      </PanelBody>
      <RowActions>
        <IconButton title="Add layer" onClick={addLayer}>＋</IconButton>
        <IconButton title="Delete layer" disabled={layers.length <= 1}
          onClick={() => activeLayerId && removeLayer(activeLayerId)}>🗑</IconButton>
        <IconButton title={active?.locked ? 'Unlock' : 'Lock'}
          onClick={() => active && updateLayer(active.id, { locked: !active.locked })}>
          {active?.locked ? '🔓' : '🔒'}
        </IconButton>
      </RowActions>
    </Panel>
  );
}
