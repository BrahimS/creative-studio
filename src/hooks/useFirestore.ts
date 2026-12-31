import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { useOnlineStatus } from './useOnlineStatus';
import { artworkService } from '../services/artworkService';
import { localDb } from '../services/localDb';
import type { ArtworkMeta } from '../types/artwork';

export interface ArtworkRow {
  meta: ArtworkMeta;
  thumbnail: string | null;
}

/** Local-first artwork list with opportunistic cloud merge. */
export function useArtworks() {
  const { user } = useAuth();
  const online = useOnlineStatus();
  const [rows, setRows] = useState<ArtworkRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const local = await localDb.listArtworks();
    setRows(local.map((r) => ({ meta: r.meta, thumbnail: r.thumbnail })));
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    if (user && online) {
      artworkService.flushPendingOps(user.uid)
        .then(() => artworkService.mergeCloudList(user.uid))
        .then(refresh)
        .catch(() => {});
    }
  }, [user, online, refresh]);

  return { rows, loading, refresh };
}
