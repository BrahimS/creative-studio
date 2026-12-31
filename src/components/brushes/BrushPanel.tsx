import styled from 'styled-components';
import { useDrawingStore } from '../../store/drawingStore';
import { Panel, PanelBody, PanelHeader, SliderLabel, SliderRow } from '../panels/Panel';
import { RangeInput } from '../common/Input';

const BrushList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing(1)};
`;

const BrushItem = styled.button<{ $active: boolean }>`
  text-align: left;
  padding: ${({ theme }) => `${theme.spacing(2)} ${theme.spacing(3)}`};
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ $active, theme }) => ($active ? theme.colors.primary : theme.colors.border)};
  background: ${({ $active, theme }) => ($active ? theme.colors.surfaceHover : 'transparent')};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  cursor: pointer;
  &:hover { background: ${({ theme }) => theme.colors.surfaceHover}; }
`;

export function BrushPanel() {
  const { brushes, activeBrushId, setActiveBrush, updateBrush } = useDrawingStore();
  const brush = brushes.find((b) => b.id === activeBrushId);

  return (
    <Panel style={{ width: 260 }}>
      <PanelHeader>Brushes</PanelHeader>
      <PanelBody>
        <BrushList>
          {brushes.map((b) => (
            <BrushItem key={b.id} $active={b.id === activeBrushId} onClick={() => setActiveBrush(b.id)}>
              {b.name}
            </BrushItem>
          ))}
        </BrushList>
        {brush && (
          <>
            <SliderRow>
              <SliderLabel><span>Size</span><span>{Math.round(brush.size)}px</span></SliderLabel>
              <RangeInput min={1} max={200} value={brush.size}
                onChange={(e) => updateBrush(brush.id, { size: +e.target.value })} />
            </SliderRow>
            <SliderRow>
              <SliderLabel><span>Opacity</span><span>{Math.round(brush.opacity * 100)}%</span></SliderLabel>
              <RangeInput min={0} max={100} value={brush.opacity * 100}
                onChange={(e) => updateBrush(brush.id, { opacity: +e.target.value / 100 })} />
            </SliderRow>
            <SliderRow>
              <SliderLabel><span>Flow</span><span>{Math.round(brush.flow * 100)}%</span></SliderLabel>
              <RangeInput min={1} max={100} value={brush.flow * 100}
                onChange={(e) => updateBrush(brush.id, { flow: +e.target.value / 100 })} />
            </SliderRow>
            <SliderRow>
              <SliderLabel><span>Hardness</span><span>{Math.round(brush.hardness * 100)}%</span></SliderLabel>
              <RangeInput min={0} max={100} value={brush.hardness * 100}
                onChange={(e) => updateBrush(brush.id, { hardness: +e.target.value / 100 })} />
            </SliderRow>
          </>
        )}
      </PanelBody>
    </Panel>
  );
}
