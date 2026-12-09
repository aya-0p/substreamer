import { artistPath, creditArtistId, creditKeyOfId, creditsOf, mergeById } from '../artistCredits';

const keys = (artist: string | null | undefined, title: string | null | undefined) =>
  creditsOf(artist, title).map((c) => c.key);

describe('creditsOf', () => {
  it('splits the artist on commas, with or without a following space', () => {
    expect(keys('aa,bb', 'T')).toEqual(['aa', 'bb']);
    expect(keys('aa, bb', 'T')).toEqual(['aa', 'bb']);
    expect(keys('aa ,  bb , cc', 'T')).toEqual(['aa', 'bb', 'cc']);
  });

  it('takes everything after the first slash of the title as artist text', () => {
    expect(keys('aa', 'A/xx')).toEqual(['aa', 'xx']);
    expect(keys('aa', 'A/xx, yy')).toEqual(['aa', 'xx', 'yy']);
    // Only the first slash splits the title; later slashes stay inside the tail's name
    // (normalize turns the punctuation into a space).
    expect(keys('aa', 'A/xx/yy')).toEqual(['aa', 'xx yy']);
  });

  it('drops empty parts and repeats within a song', () => {
    expect(keys('aa,,bb,', 'T')).toEqual(['aa', 'bb']);
    expect(keys('aa, AA', 'A/aa')).toEqual(['aa']);
    expect(keys(null, null)).toEqual([]);
    expect(keys('', 'A/')).toEqual([]);
  });

  it('keeps the name as written and gives an article-stripped sort key', () => {
    expect(creditsOf('The Beatles, Prince', 'T')).toEqual([
      { key: 'the beatles', sortKey: 'beatles', name: 'The Beatles' },
      { key: 'prince', sortKey: 'prince', name: 'Prince' },
    ]);
  });

  it('groups the worked example: aa -> A,C  bb -> B,C  xx -> A,C', () => {
    const songs = [
      { id: 'A', title: 'A/xx', artist: 'aa' },
      { id: 'B', title: 'B/bb', artist: 'bb' },
      { id: 'C', title: 'C/xx', artist: 'aa,bb' },
    ];
    const byArtist = new Map<string, string[]>();
    for (const s of songs) {
      for (const c of creditsOf(s.artist, s.title)) {
        byArtist.set(c.key, [...(byArtist.get(c.key) ?? []), s.id]);
      }
    }
    expect(byArtist.get('aa')).toEqual(['A', 'C']);
    expect(byArtist.get('bb')).toEqual(['B', 'C']);
    expect(byArtist.get('xx')).toEqual(['A', 'C']);
  });
});

describe('credit ids', () => {
  it('round-trips a key and rejects a server id', () => {
    expect(creditKeyOfId(creditArtistId('aa bb'))).toBe('aa bb');
    expect(creditKeyOfId('artist-12')).toBeNull();
  });
});

describe('artistPath', () => {
  it('encodes a credit id and leaves a server id alone', () => {
    expect(artistPath('credit:a b/c')).toBe(`/artist/${encodeURIComponent('credit:a b/c')}`);
    expect(artistPath('ar-1')).toBe('/artist/ar-1');
  });
});

describe('mergeById', () => {
  it('keeps the primary entries and appends only unseen extras', () => {
    expect(mergeById([{ id: 'a', v: 1 }], [{ id: 'a', v: 2 }, { id: 'b', v: 3 }])).toEqual([
      { id: 'a', v: 1 },
      { id: 'b', v: 3 },
    ]);
  });
});
