import { getAlbumDetail } from '../db/repository/details';
import { getDb } from '../store/persistence/db';
import { playTrack } from './playerService';
import { getAlbum, type AlbumID3, type Child } from './subsonicService';

/** The songs of an album from the local database, or the server when none are held. */
async function songsOfAlbum(albumId: string): Promise<Child[]> {
  const db = getDb();
  const local = db ? (await getAlbumDetail(db, albumId))?.songs : undefined;
  if (local?.length) return local;
  return (await getAlbum(albumId))?.song ?? [];
}

/** Play an album's songs from the first one, without opening the album screen. */
export async function playAlbumSongs(album: AlbumID3): Promise<void> {
  const songs = await songsOfAlbum(album.id);
  if (songs.length === 0) return;
  await playTrack(songs[0], songs);
}

/** The album's first song, read from the local database; null when none is held. */
export async function firstSongOfAlbum(albumId: string): Promise<Child | null> {
  const db = getDb();
  if (!db) return null;
  return (await getAlbumDetail(db, albumId))?.songs[0] ?? null;
}
