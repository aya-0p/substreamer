import ExpoKanaReadingModule from './ExpoKanaReadingModule';

/**
 * Hiragana reading of Japanese text that contains kanji, or null when the text has no kanji
 * or the platform cannot produce a reading (Android, a build without the native module).
 *
 * iOS only: it reads the system dictionary behind CFStringTokenizer. Readings of names the
 * dictionary does not know, and of long vowels, are best effort.
 */
export function readingOf(text: string): string | null {
  return ExpoKanaReadingModule.readingOf(text);
}
