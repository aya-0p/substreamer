import ExpoKanaReadingModule from '../ExpoKanaReadingModule';
import { readingOf } from '../index';

const mockModule = jest.mocked(ExpoKanaReadingModule);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('readingOf', () => {
  it('passes the text to native and returns its reading', () => {
    mockModule.readingOf.mockReturnValue('うただひかる');
    expect(readingOf('宇多田ヒカル')).toBe('うただひかる');
    expect(mockModule.readingOf).toHaveBeenCalledWith('宇多田ヒカル');
  });

  it('returns null when native has no reading', () => {
    mockModule.readingOf.mockReturnValue(null);
    expect(readingOf('Hey Jude')).toBeNull();
  });
});
