import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { NavBar } from '../components/common/NavBar';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Field, Input, Label, Select } from '../components/common/Input';
import { FullPageSpinner, Spinner } from '../components/common/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { artworkService } from '../services/artworkService';
import { localDb } from '../services/localDb';
import type { ArtworkMeta } from '../types/artwork';

const Page = styled.main`
  max-width: 1100px;
  margin: 0 auto;
  padding: ${({ theme }) => `${theme.spacing(8)} ${theme.spacing(6)}`};
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${({ theme }) => theme.spacing(6)};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: ${({ theme }) => theme.spacing(4)};
`;

const ArtCard = styled(Card)`
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  transition: transform ${({ theme }) => theme.transitions.fast}, box-shadow ${({ theme }) => theme.transitions.fast};
  &:hover { transform: translateY(-2px); box-shadow: ${({ theme }) => theme.shadows.md}; }
`;

const Thumb = styled.div<{ $bg: string; $img?: string }>`
  aspect-ratio: 4/3;
  background: ${({ $bg }) => $bg};
  ${({ $img }) => $img && `background-image: url(${$img}); background-size: cover; background-position: center;`}
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const CardBody = styled.div`padding: ${({ theme }) => theme.spacing(3)};`;
const CardTitle = styled.div`font-weight: ${({ theme }) => theme.typography.weights.medium}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;
const CardMeta = styled.div`font-size: ${({ theme }) => theme.typography.sizes.xs}; color: ${({ theme }) => theme.colors.textMuted}; margin-top: ${({ theme }) => theme.spacing(1)};`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${({ theme }) => theme.spacing(16)};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

interface Row { meta: ArtworkMeta; thumbnail: string | null }

export default function DashboardPage() {
  const { user } = useAuth();
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('Untitled');
  const [size, setSize] = useState('2048x2048');
  const [bg, setBg] = useState('#ffffff');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const local = await localDb.listArtworks();
    setRows(local.map((r) => ({ meta: r.meta, thumbnail: r.thumbnail })));
  };

  useEffect(() => {
    refresh();
    if (user && online) {
      artworkService.flushPendingOps(user.uid).then(() => artworkService.mergeCloudList(user.uid)).then(refresh).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, online]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const [w, h] = size.split('x').map(Number);
    const { meta } = await artworkService.createArtwork(user.uid, {
      title: title.trim() || 'Untitled', width: w, height: h, backgroundColor: bg,
    });
    if (online) {
      artworkService.flushPendingOps(user.uid).then(refresh).catch(() => {});
    }
    navigate(`/draw/${meta.id}`);
  };

  const remove = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!user || !confirm('Delete this artwork permanently?')) return;
    await artworkService.deleteArtwork(user.uid, id);
    refresh();
  };

  if (!rows) return <FullPageSpinner><Spinner $size={32} /></FullPageSpinner>;

  return (
    <>
      <NavBar />
      <Page>
        <HeaderRow>
          <h1 style={{ margin: 0 }}>My Artworks {!online && <span style={{ fontSize: 14, color: 'gray' }}>(offline)</span>}</h1>
          <Button onClick={() => setCreating(true)}>＋ New canvas</Button>
        </HeaderRow>
        {rows.length === 0 ? (
          <EmptyState>
            <p>No artworks yet.</p>
            <Button onClick={() => setCreating(true)}>Create your first canvas</Button>
          </EmptyState>
        ) : (
          <Grid>
            {rows.map(({ meta, thumbnail }) => (
              <ArtCard key={meta.id} onClick={() => navigate(`/draw/${meta.id}`)}>
                <Thumb $bg={meta.backgroundColor} $img={thumbnail ?? undefined} />
                <CardBody>
                  <CardTitle>{meta.title}</CardTitle>
                  <CardMeta>
                    {meta.canvasWidth}×{meta.canvasHeight} · {new Date(meta.updatedAt).toLocaleDateString()}
                    {meta.syncStatus !== 'synced' && ` · ${meta.syncStatus}`}
                    {' · '}
                    <a href="#" onClick={(e) => remove(e, meta.id)} style={{ color: 'inherit' }}>delete</a>
                  </CardMeta>
                </CardBody>
              </ArtCard>
            ))}
          </Grid>
        )}
      </Page>
      <Modal open={creating} title="New canvas" onClose={() => setCreating(false)}>
        <form onSubmit={create}>
          <Field><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field>
            <Label>Size</Label>
            <Select value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="1024x1024">1024 × 1024</option>
              <option value="2048x2048">2048 × 2048</option>
              <option value="1920x1080">1920 × 1080</option>
              <option value="1080x1920">1080 × 1920</option>
              <option value="3000x2000">3000 × 2000</option>
            </Select>
          </Field>
          <Field>
            <Label>Background</Label>
            <Input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ height: 40, padding: 4 }} />
          </Field>
          <Button type="submit" $fullWidth disabled={busy}>{busy ? <Spinner $size={16} /> : 'Create'}</Button>
        </form>
      </Modal>
    </>
  );
}
