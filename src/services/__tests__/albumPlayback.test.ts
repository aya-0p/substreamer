const mockPlayTrack = jest.fn();
const mockGetAlbum = jest.fn();
const mockGetAlbumDetail = jest.fn();
let mockDb: object | null = {};

jest.mock('../playerService', () => ({ playTrack: (...a: unknown[]) => mockPlayTrack(...a) }));
jest.mock('../subsonicService', () => ({ getAlbum: (...a: unknown[]) => mockGetAlbum(...a) }));
jest.mock('../../db/repository/details', () => ({
  getAlbumDetail: (...a: unknown[]) => mockGetAlbumDetail(...a),
}));
jest.mock('../../store/persistence/db', () => ({ getDb: () => mockDb }));

import { firstSongOfAlbum, playAlbumSongs } from '../albumPlayback';

const album = { id: 'a1', name: 'A' } as never;
const song = (id: string) => ({ id, title: id }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  mockDb = {};
});

describe('playAlbumSongs', () => {
  it('plays the locally held songs from the first', async () => {
    mockGetAlbumDetail.mockResolvedValue({ songs: [song('s1'), song('s2')] });
    await playAlbumSongs(album);
    expect(mockPlayTrack).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }), [
      expect.objectContaining({ id: 's1' }),
      expect.objectContaining({ id: 's2' }),
    ]);
    expect(mockGetAlbum).not.toHaveBeenCalled();
  });

  it('asks the server when the database holds no songs', async () => {
    mockGetAlbumDetail.mockResolvedValue({ songs: [] });
    mockGetAlbum.mockResolvedValue({ song: [song('s9')] });
    await playAlbumSongs(album);
    expect(mockPlayTrack).toHaveBeenCalledWith(expect.objectContaining({ id: 's9' }), expect.any(Array));
  });

  it('asks the server when there is no database', async () => {
    mockDb = null;
    mockGetAlbum.mockResolvedValue({ song: [song('s9')] });
    await playAlbumSongs(album);
    expect(mockPlayTrack).toHaveBeenCalledTimes(1);
  });

  it('plays nothing when no songs are found anywhere', async () => {
    mockGetAlbumDetail.mockResolvedValue(null);
    mockGetAlbum.mockResolvedValue(null);
    await playAlbumSongs(album);
    expect(mockPlayTrack).not.toHaveBeenCalled();
  });
});

describe('firstSongOfAlbum', () => {
  it('returns the first song, or null when there is none or no database', async () => {
    mockGetAlbumDetail.mockResolvedValueOnce({ songs: [song('s1')] });
    expect(await firstSongOfAlbum('a1')).toEqual(expect.objectContaining({ id: 's1' }));
    mockGetAlbumDetail.mockResolvedValueOnce({ songs: [] });
    expect(await firstSongOfAlbum('a1')).toBeNull();
    mockGetAlbumDetail.mockResolvedValueOnce(null);
    expect(await firstSongOfAlbum('a1')).toBeNull();
    mockDb = null;
    expect(await firstSongOfAlbum('a1')).toBeNull();
  });
});
