import styled from 'styled-components';
import { useDrawingStore } from '../../store/drawingStore';

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(2)};
`;

const Swatch = styled.input.attrs({ type: 'color' })`
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: none;
  cursor: pointer;
`;

const presets = [
  '#1a1d23', '#ffffff', '#dc2626', '#ea580c', '#f59e0b',
  '#16a34a', '#0ea5e9', '#4f46e5', '#a855f7', '#ec4899',
];

const Preset = styled.button<{ $color: string; $active: boolean }>`
  width: 22px;
  height: 22px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ $color }) => $color};
  border: 2px solid ${({ $active, theme }) => ($active ? theme.colors.primary : theme.colors.border)};
  cursor: pointer;
`;

export function ColorPicker() {
  const { color, setColor } = useDrawingStore();
  return (
    <Wrapper>
      <Swatch value={color} onChange={(e) => setColor(e.target.value)} title="Color" />
      {presets.map((c) => (
        <Preset key={c} $color={c} $active={c === color} onClick={() => setColor(c)} aria-label={c} />
      ))}
    </Wrapper>
  );
}
