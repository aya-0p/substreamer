const mockNative = jest.fn<string | null, [string]>();
jest.mock('expo-kana-reading', () => ({ readingOf: (text: string) => mockNative(text) }));

import { readingOf } from '../kanaReading';

beforeEach(() => {
  mockNative.mockReset();
  mockNative.mockReturnValue(null);
});

describe('readingOf', () => {
  it('returns null without calling native for empty or kanji-free names', () => {
    expect(readingOf(null)).toBeNull();
    expect(readingOf('')).toBeNull();
    expect(readingOf('Hey Jude')).toBeNull();
    expect(readingOf('ヒカル')).toBeNull();
    expect(mockNative).not.toHaveBeenCalled();
  });

  it('uses the native reading for a name with kanji, normalized', () => {
    mockNative.mockReturnValue('ウタダひかる');
    expect(readingOf('宇多田ヒカル')).toBe('うたたひかる');
    expect(mockNative).toHaveBeenCalledWith('宇多田ヒカル');
  });

  it('is null when native has no reading or only repeats the name', () => {
    expect(readingOf('東京')).toBeNull();
    mockNative.mockReturnValue('東京');
    expect(readingOf('東京 ')).toBeNull();
  });

  it('prefers a sortName without kanji over the native reading', () => {
    expect(readingOf('夜に駆ける', 'よるにかける')).toBe('よるにかける');
    expect(mockNative).not.toHaveBeenCalled();
  });

  it('ignores a sortName that still has kanji, or equals the name, and asks native', () => {
    mockNative.mockReturnValue('よる');
    expect(readingOf('夜2', '夜')).toBe('よる');
    expect(readingOf('夜3', '夜3')).toBe('よる');
  });

  it('memoises per name and sortName', () => {
    mockNative.mockReturnValue('ひる');
    expect(readingOf('昼')).toBe('ひる');
    expect(readingOf('昼')).toBe('ひる');
    expect(readingOf('昼', 'めし')).toBe('めし');
    expect(mockNative).toHaveBeenCalledTimes(1);
  });
});
