import { readingOf as nativeReadingOf } from 'expo-kana-reading';

import { normalize, normalizeReading } from '../services/searchMatch';

/** CJK unified ideographs (plus extension A) and the iteration mark 々. */
const HAN = /[㐀-䶿一-鿿々]/;

/** Bounded so a long-running session cannot grow it without limit. */
const MEMO_LIMIT = 100_000;
const memo = new Map<string, string | null>();

function compute(name: string, sortName: string | null | undefined): string | null {
  // A sortName holding no kanji is a curated reading (or at least a usable spelling).
  if (sortName && sortName !== name && !HAN.test(sortName)) {
    const fromSort = normalizeReading(sortName, normalize(name));
    if (fromSort) return fromSort;
  }
  if (!HAN.test(name)) return null;
  const native = nativeReadingOf(name);
  if (!native) return null;
  const reading = normalize(native);
  return reading && reading !== normalize(name) ? reading : null;
}

/**
 * The searchable reading of a name: its server `sortName` when that spells it without
 * kanji, else the system reading (iOS) of a name that has kanji. Null when neither applies.
 * Memoised, so the per-keystroke offline scan and repeated syncs pay for each string once.
 */
export function readingOf(
  name: string | null | undefined,
  sortName?: string | null,
): string | null {
  if (!name) return null;
  const key = sortName ? `${name}\u0000${sortName}` : name;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const reading = compute(name, sortName);
  if (memo.size >= MEMO_LIMIT) memo.clear();
  memo.set(key, reading);
  return reading;
}
