jest.mock('expo-kana-reading', () => ({
  readingOf: (text: string) => (text === '夜に駆ける' ? 'よるにかける' : null),
}));

import type { AlbumID3, ArtistID3, Child } from 'subsonic-api';

import { albumRow, artistRow, songRow } from '../mappers';

describe('norm_reading in the row mappers', () => {
  it('fills it from the system reading when the name has kanji and no usable sortName', () => {
    const song = { id: 's', title: '夜に駆ける', isDir: false } as Child;
    const album = { id: 'al', name: '夜に駆ける', created: new Date(0) } as unknown as AlbumID3;
    const artist = { id: 'ar', name: '夜に駆ける' } as ArtistID3;
    expect(songRow(song).norm_reading).toBe('よるにかける');
    expect(albumRow(album).norm_reading).toBe('よるにかける');
    expect(artistRow(artist).norm_reading).toBe('よるにかける');
  });

  it('leaves it null for a name with no reading', () => {
    expect(songRow({ id: 's', title: 'Hey Jude', isDir: false } as Child).norm_reading).toBeNull();
  });
});
