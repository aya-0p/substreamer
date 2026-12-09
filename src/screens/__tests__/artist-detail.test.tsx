jest.mock('../../store/persistence/kvStorage', () =>
  require('../../store/persistence/__mocks__/kvStorage'),
);

jest.mock('@shopify/flash-list', () => {
  const { View } = require('react-native');
  return {
    FlashList: ({ data, renderItem, ListHeaderComponent }: any) => (
      <View>
        {ListHeaderComponent}
        {data.map((item: unknown, index: number) => (
          <View key={index}>{renderItem({ item, index })}</View>
        ))}
      </View>
    ),
  };
});

let mockId = 'credit:aa';
jest.mock('expo-router', () => ({
  Stack: { Toolbar: Object.assign(() => null, { Button: () => null }) },
  useLocalSearchParams: () => ({ id: mockId }),
  useNavigation: () => ({ setOptions: jest.fn() }),
}));
jest.mock('../../hooks/useTransitionComplete', () => ({ useTransitionComplete: () => true }));
jest.mock('../../hooks/useRefreshControlKey', () => ({ useRefreshControlKey: () => 0 }));
jest.mock('../../hooks/useLayoutMode', () => ({ useLayoutMode: () => 'narrow' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../services/detailFetchService', () => ({
  fetchArtistBase: jest.fn(async () => null),
  fetchArtistBio: jest.fn(async () => null),
  fetchArtistInfo: jest.fn(async () => null),
  fetchArtistTopSongs: jest.fn(async () => null),
}));
jest.mock('../../services/moreOptionsService', () => ({
  playAllByArtist: jest.fn(),
  playMoreByArtist: jest.fn(),
  toggleStar: jest.fn(),
}));
jest.mock('../../services/playerService', () => ({ playTrack: jest.fn() }));
jest.mock('../../components/BottomChrome', () => ({ BottomChrome: () => null }));
jest.mock('../../components/DetailScreenBackground', () => ({ DetailScreenBackground: () => null }));
jest.mock('../../components/CachedImage', () => ({ CachedImage: () => null }));
jest.mock('../../components/MoreOptionsButton', () => ({ MoreOptionsButton: () => null }));
jest.mock('../../components/SongRow', () => {
  const { Text } = require('react-native');
  return { SongRow: ({ song }: { song: { id: string } }) => <Text>{`song:${song.id}`}</Text> };
});
jest.mock('../../components/AlbumRow', () => {
  const { Text } = require('react-native');
  return { AlbumRow: () => <Text>ALBUM ROW</Text> };
});

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

import { ensureNormalizedSchema } from '../../db/createNormalizedTables';
import { upsertSongs } from '../../db/repository/songs';
import { getDb } from '../../store/persistence/db';
import { ArtistDetailScreen } from '../artist-detail';

const db = () => getDb()!;

beforeAll(() => ensureNormalizedSchema(db()));

describe('ArtistDetailScreen — lists the artist’s songs', () => {
  beforeEach(async () => {
    db().runSync('DELETE FROM songs');
    await upsertSongs(db(), [
      { id: 's1', title: 'A/xx', artist: 'aa' },
      { id: 's2', title: 'B', artist: 'bb' },
      { id: 's3', title: 'C', artist: 'aa, bb' },
    ] as never);
  });

  it('shows the songs crediting the artist, not albums', async () => {
    mockId = 'credit:aa';
    const r = render(<ArtistDetailScreen />);
    await waitFor(() => expect(r.queryByText('song:s1')).not.toBeNull());
    expect(r.queryByText('song:s3')).not.toBeNull();
    expect(r.queryByText('song:s2')).toBeNull();
    expect(r.queryByText('ALBUM ROW')).toBeNull();
    expect(r.queryByText('2 songs')).not.toBeNull();
  });

  it('matches the slash-title artist too', async () => {
    mockId = 'credit:xx';
    const r = render(<ArtistDetailScreen />);
    await waitFor(() => expect(r.queryByText('song:s1')).not.toBeNull());
    expect(r.queryByText('song:s3')).toBeNull();
  });
});
