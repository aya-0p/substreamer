/**
 * Split artists over `song_credits`: the individual artists a song names (its artist text
 * split on commas, plus the text after the first slash of its title). One artist per
 * credit key, however many songs name it. The list pages on `(sort_key, key)`; a credit
 * whose name matches a server artist carries that artist's id and fields.
 */
import type { AlbumID3, Child } from 'subsonic-api';

import type { InternalDb } from '../client';
import {
  ALBUM_LIST_COLS,
  albumListRowToAlbumID3,
  hydrateAlbumRows,
  type AlbumListRow,
} from './albums';
import { ARTIST_LIST_COLS, listArtists, listArtistsBefore, type ArtistListRow } from './artists';
import type { Cursor, Page } from './core';
import { SONG_LIST_COLS_S, hydrateSongRows, songListRowToChild, type SongListRow } from './songs';
import { creditArtistId } from '../../utils/artistCredits';

/** A split artist as the artist list shows it. `credit_key` is the grouping key the paging
 *  cursor needs; `id` is the server artist's id when one has the same name, else a
 *  `credit:` id. */
export interface CreditArtistRow extends ArtistListRow {
  credit_key: string;
}

interface CreditGroup {
  sort_key: string;
  key: string;
  name: string;
}

/** The cursor that continues after (or, for `before`, ends before) this row. */
export const creditArtistCursorOf = (r: CreditArtistRow): Cursor => ({
  sortKey: r.sort_title ?? '',
  id: r.credit_key,
});

const GROUPS = 'SELECT sort_key, key, MIN(name) AS name FROM song_credits';

/** Server artist rows for a set of credit keys, by `artists.norm_name`. */
async function serverArtistsByKey(
  db: InternalDb,
  keys: string[],
): Promise<Map<string, ArtistListRow & { norm_name: string }>> {
  const rows = await db.getAllAsync<ArtistListRow & { norm_name: string }>(
    `SELECT ${ARTIST_LIST_COLS}, norm_name FROM artists ` +
      `WHERE norm_name IN (SELECT value FROM json_each(?)) ORDER BY id`,
    [JSON.stringify(keys)],
  );
  const byKey = new Map<string, ArtistListRow & { norm_name: string }>();
  for (const r of rows) if (!byKey.has(r.norm_name)) byKey.set(r.norm_name, r);
  return byKey;
}

/** Album and song counts and a cover for each credit key — one batched query for the page. */
async function creditStats(
  db: InternalDb,
  keys: string[],
): Promise<Map<string, { album_count: number; song_count: number; cover_art: string | null }>> {
  const rows = await db.getAllAsync<{
    key: string;
    album_count: number;
    song_count: number;
    cover_art: string | null;
  }>(
    `SELECT c.key AS key, COUNT(DISTINCT s.album_id) AS album_count, COUNT(DISTINCT c.song_id) AS song_count, MIN(s.cover_art) AS cover_art ` +
      `FROM song_credits c JOIN songs s ON s.id = c.song_id ` +
      `WHERE c.key IN (SELECT value FROM json_each(?)) GROUP BY c.key`,
    [JSON.stringify(keys)],
  );
  return new Map(rows.map((r) => [r.key, r]));
}

async function toRows(db: InternalDb, groups: CreditGroup[]): Promise<CreditArtistRow[]> {
  if (groups.length === 0) return [];
  const keys = groups.map((g) => g.key);
  const [servers, stats] = await Promise.all([serverArtistsByKey(db, keys), creditStats(db, keys)]);
  return groups.map((g): CreditArtistRow => {
    const server = servers.get(g.key);
    const stat = stats.get(g.key);
    return {
      id: server?.id ?? creditArtistId(g.key),
      credit_key: g.key,
      name: server?.name ?? g.name,
      sort_name: server?.sort_name ?? null,
      sort_title: g.sort_key,
      cover_art: server?.cover_art ?? stat?.cover_art ?? null,
      artist_image_url: server?.artist_image_url ?? null,
      album_count: stat?.album_count ?? server?.album_count ?? 0,
      song_count: stat?.song_count,
      starred: server?.starred ?? null,
      user_rating: server?.user_rating ?? null,
      music_brainz_id: server?.music_brainz_id ?? null,
    };
  });
}

export async function listCreditArtists(
  db: InternalDb,
  opts: { cursor?: Cursor | null; letter?: string | null; limit: number },
): Promise<Page<CreditArtistRow>> {
  let where = '';
  const params: (string | number)[] = [];
  if (opts.cursor) {
    where = 'WHERE (sort_key, key) > (?, ?)';
    params.push(opts.cursor.sortKey, opts.cursor.id);
  } else if (opts.letter != null) {
    where = 'WHERE sort_key >= ?';
    params.push(opts.letter.toLowerCase());
  }
  const groups = await db.getAllAsync<CreditGroup>(
    `${GROUPS} ${where} GROUP BY sort_key, key ORDER BY sort_key, key LIMIT ?`,
    [...params, opts.limit + 1],
  );
  const hasMore = groups.length > opts.limit;
  const page = hasMore ? groups.slice(0, opts.limit) : groups;
  const last = hasMore ? page[page.length - 1] : null;
  return {
    rows: await toRows(db, page),
    nextCursor: last ? { sortKey: last.sort_key, id: last.key } : null,
  };
}

export async function listCreditArtistsBefore(
  db: InternalDb,
  opts: { before: Cursor; limit: number },
): Promise<{ rows: CreditArtistRow[]; prevCursor: Cursor | null }> {
  const desc = await db.getAllAsync<CreditGroup>(
    `${GROUPS} WHERE (sort_key, key) < (?, ?) GROUP BY sort_key, key ` +
      `ORDER BY sort_key DESC, key DESC LIMIT ?`,
    [opts.before.sortKey, opts.before.id, opts.limit + 1],
  );
  const hasMore = desc.length > opts.limit;
  const page = (hasMore ? desc.slice(0, opts.limit) : desc).reverse();
  const first = page.length ? page[0] : null;
  return {
    rows: await toRows(db, page),
    prevCursor: hasMore && first ? { sortKey: first.sort_key, id: first.key } : null,
  };
}

/** One split artist by key, or null when no song names it. */
export async function getCreditArtist(db: InternalDb, key: string): Promise<CreditArtistRow | null> {
  const group = await db.getFirstAsync<CreditGroup>(
    `${GROUPS} WHERE key = ? GROUP BY sort_key, key`,
    [key],
  );
  if (!group) return null;
  return (await toRows(db, [group]))[0] ?? null;
}

/** Every song that names this artist, in title order. */
export async function listCreditArtistSongs(db: InternalDb, key: string): Promise<Child[]> {
  const rows = await db.getAllAsync<SongListRow>(
    `SELECT ${SONG_LIST_COLS_S} FROM songs s ` +
      `WHERE s.id IN (SELECT song_id FROM song_credits WHERE key = ?) ORDER BY s.sort_title, s.id`,
    [key],
  );
  await hydrateSongRows(db, rows);
  return rows.map(songListRowToChild);
}

/** The albums holding at least one song that names this artist, newest first. */
export async function listCreditArtistAlbums(db: InternalDb, key: string): Promise<AlbumID3[]> {
  const rows = await db.getAllAsync<AlbumListRow>(
    `SELECT ${ALBUM_LIST_COLS} FROM albums WHERE id IN (` +
      `SELECT s.album_id FROM songs s JOIN song_credits c ON c.song_id = s.id WHERE c.key = ?) ` +
      `ORDER BY year DESC, sort_title, id`,
    [key],
  );
  await hydrateAlbumRows(db, rows);
  return rows.map(albumListRowToAlbumID3);
}

/**
 * Search candidates over the split artists: exact, prefix, then any-token infix on the key,
 * capped. `norm` is the already-normalized query and `tokens` its words.
 */
export async function searchCreditArtists(
  db: InternalDb,
  norm: string,
  tokens: readonly string[],
  cap = 80,
): Promise<CreditArtistRow[]> {
  if (!norm) return [];
  try {
    const infix = tokens.map(() => 'key LIKE ?').join(' OR ');
    const groups = await db.getAllAsync<CreditGroup>(
      `${GROUPS} WHERE key = ? OR key LIKE ?${infix ? ` OR ${infix}` : ''} ` +
        `GROUP BY sort_key, key ORDER BY length(key), sort_key LIMIT ?`,
      [norm, `${norm}%`, ...tokens.map((t) => `%${t}%`), cap],
    );
    return await toRows(db, groups);
  } catch {
    /* best-effort recall, like the other candidate queries */
    return [];
  }
}

/** True once any song has been written with its credits. A library synced before credits
 *  existed has none until its next song sync. */
async function hasCredits(db: InternalDb): Promise<boolean> {
  return (await db.getFirstAsync<{ x: number }>('SELECT 1 AS x FROM song_credits LIMIT 1')) != null;
}

/**
 * The artist browse list: the split artists, or the server's artist rows until the library
 * has credits. A server row's `credit_key` is its id, which is what its cursor carries.
 */
export async function listBrowseArtists(
  db: InternalDb,
  opts: { cursor?: Cursor | null; letter?: string | null; limit: number },
): Promise<Page<CreditArtistRow>> {
  if (await hasCredits(db)) return listCreditArtists(db, opts);
  const page = await listArtists(db, opts);
  return { rows: page.rows.map((r) => ({ ...r, credit_key: r.id })), nextCursor: page.nextCursor };
}

export async function listBrowseArtistsBefore(
  db: InternalDb,
  opts: { before: Cursor; limit: number },
): Promise<{ rows: CreditArtistRow[]; prevCursor: Cursor | null }> {
  if (await hasCredits(db)) return listCreditArtistsBefore(db, opts);
  const page = await listArtistsBefore(db, opts);
  return { rows: page.rows.map((r) => ({ ...r, credit_key: r.id })), prevCursor: page.prevCursor };
}
