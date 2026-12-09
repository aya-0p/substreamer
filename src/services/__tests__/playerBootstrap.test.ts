/** playerBootstrap — Siri vocabulary donation is on, except in a sideload build. */
const mockConfigure = jest.fn().mockResolvedValue(undefined);
let mockExtra: Record<string, unknown> | undefined;

jest.mock('react-native-queue-player', () => ({
  getTrackPlayer: () => ({ configure: mockConfigure }),
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return { extra: mockExtra };
    },
  },
}));
jest.mock('../headlessMediaService', () => ({ installHeadlessMediaService: jest.fn() }));
jest.mock('../../store/playbackSettingsStore', () => ({ LOOKAHEAD_MAX_CACHE_MB: 100 }));

function bootstrapWith(extra: Record<string, unknown> | undefined) {
  mockExtra = extra;
  mockConfigure.mockClear();
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('../playerBootstrap');
  });
  return mockConfigure.mock.calls[0][0];
}

describe('playerBootstrap voiceVocabularyDonationEnabled', () => {
  it('is on for a normal build', () => {
    expect(bootstrapWith({}).voiceVocabularyDonationEnabled).toBe(true);
  });

  it('is on when expo config has no extra', () => {
    expect(bootstrapWith(undefined).voiceVocabularyDonationEnabled).toBe(true);
  });

  it('is off for a sideload build', () => {
    expect(bootstrapWith({ sideloadBuild: true }).voiceVocabularyDonationEnabled).toBe(false);
  });
});
