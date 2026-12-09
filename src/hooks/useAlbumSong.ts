import { useEffect, useState } from 'react';

import { firstSongOfAlbum } from '../services/albumPlayback';
import type { Child } from '../services/subsonicService';

/** The first song of an album when the local database holds it, otherwise null. */
export function useAlbumSong(albumId: string): Child | null {
  const [song, setSong] = useState<Child | null>(null);
  useEffect(() => {
    let alive = true;
    setSong(null);
    firstSongOfAlbum(albumId)
      .then((s) => { if (alive) setSong(s); })
      .catch(() => { /* the card keeps the album's own name and artist */ });
    return () => { alive = false; };
  }, [albumId]);
  return song;
}
