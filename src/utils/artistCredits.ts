import { normalize, normalizeArtist } from '../services/searchMatch';

/** One artist named by a song, after splitting. */
export interface ArtistCredit {
  /** Grouping key — `normalize(name)`, the same as `artists.norm_name`. */
  key: string;
  /** Sort key — `normalizeArtist(name)`: article-stripped, so "The Beatles" files under B. */
  sortKey: string;
  /** The name as written. */
  name: string;
}

/** Prefix of an artist id that has no server artist behind it. */
export const CREDIT_ID_PREFIX = 'credit:';

/** Comma, with optional spaces around it. */
const COMMA = /\s*,\s*/;

function names(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(COMMA)
    .map((n) => n.trim())
    .filter((n) => n.length > 0);
}

/**
 * The artists a song names: its artist text split on commas, plus the text after the FIRST
 * slash in its title, split the same way. One entry per distinct key, in order of first
 * appearance.
 */
export function creditsOf(
  artist: string | null | undefined,
  title: string | null | undefined,
): ArtistCredit[] {
  const written = names(artist);
  const slash = title ? title.indexOf('/') : -1;
  if (slash >= 0 && title) written.push(...names(title.slice(slash + 1)));

  const seen = new Set<string>();
  const out: ArtistCredit[] = [];
  for (const name of written) {
    const key = normalize(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, sortKey: normalizeArtist(name), name });
  }
  return out;
}

/** The id the artist screens use for a split artist that has no server artist. */
export const creditArtistId = (key: string): string => `${CREDIT_ID_PREFIX}${key}`;

/** The credit key behind a `credit:` id, or null for a server id. */
export function creditKeyOfId(id: string): string | null {
  return id.startsWith(CREDIT_ID_PREFIX) ? id.slice(CREDIT_ID_PREFIX.length) : null;
}

/** The route of an artist screen. A `credit:` id holds spaces and any script, so it is
 *  percent-encoded; the screen's `useLocalSearchParams` decodes it back. */
export function artistPath(id: string): string {
  return creditKeyOfId(id) !== null ? `/artist/${encodeURIComponent(id)}` : `/artist/${id}`;
}

/** `primary` followed by the `extra` entries whose id it does not already hold. */
export function mergeById<T extends { id: string }>(primary: readonly T[], extra: readonly T[]): T[] {
  const seen = new Set(primary.map((x) => x.id));
  return [...primary, ...extra.filter((x) => !seen.has(x.id))];
}
