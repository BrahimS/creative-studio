import styled from 'styled-components';
import { useDrawingStore } from '../../store/drawingStore';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

const Badge = styled.span<{ $tone: 'ok' | 'warn' | 'busy' | 'off' }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(1.5)};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textSecondary};
  padding: ${({ theme }) => `${theme.spacing(1)} ${theme.spacing(2.5)}`};
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const Dot = styled.span<{ $tone: 'ok' | 'warn' | 'busy' | 'off' }>`
  width: 8px; height: 8px; border-radius: 50%;
  background: ${({ $tone, theme }) =>
    $tone === 'ok' ? theme.colors.success : $tone === 'warn' ? theme.colors.warning : $tone === 'busy' ? theme.colors.accent : theme.colors.textMuted};
`;

export function SyncBadge() {
  const { syncState, lastSyncedAt, uploadProgress } = useDrawingStore();
  const online = useOnlineStatus();

  if (!online) {
    return <Badge $tone="off"><Dot $tone="off" /> Offline — changes saved locally</Badge>;
  }
  const label: Record<string, string> = {
    synced: lastSyncedAt ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Synced',
    pending: 'Unsaved changes',
    saving: uploadProgress != null ? `Uploading ${uploadProgress}%` : 'Saving…',
    conflict: 'Sync conflict — review needed',
    error: 'Sync error',
    offline: 'Offline',
  };
  const tone = syncState === 'synced' ? 'ok' : syncState === 'saving' ? 'busy' : syncState === 'pending' ? 'warn' : 'off';
  return <Badge $tone={tone}><Dot $tone={tone} />{label[syncState]}</Badge>;
}
