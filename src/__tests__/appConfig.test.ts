/**
 * `app.config.js` — the SIDELOAD_BUILD variant drops every capability that needs the app's own
 * App ID, and the default build is untouched.
 */
const baseConfig = {
  ios: {
    entitlements: {
      'com.apple.developer.networking.wifi-info': true,
      'com.apple.developer.carplay-audio': true,
    },
  },
  plugins: [
    'expo-router',
    ['react-native-queue-player', { carplay: true, siri: true, chromecast: true }],
    ['expo-build-properties', { android: {} }],
  ],
  extra: { router: {} },
};

function loadConfig(sideload: string | undefined): any {
  const previous = process.env.SIDELOAD_BUILD;
  if (sideload === undefined) delete process.env.SIDELOAD_BUILD;
  else process.env.SIDELOAD_BUILD = sideload;
  try {
    let result: any;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const build = require('../../app.config.js');
      result = build({ config: baseConfig });
    });
    return result;
  } finally {
    if (previous === undefined) delete process.env.SIDELOAD_BUILD;
    else process.env.SIDELOAD_BUILD = previous;
  }
}

const queuePlayerOptions = (config: any) =>
  config.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'react-native-queue-player')[1];

describe('app.config.js', () => {
  it('keeps Siri, CarPlay and the Wi-Fi entitlement in a normal build', () => {
    const config = loadConfig(undefined);
    expect(queuePlayerOptions(config)).toMatchObject({ carplay: true, siri: true });
    expect(Object.keys(config.ios.entitlements)).toHaveLength(2);
    expect(config.extra.sideloadBuild).toBeUndefined();
  });

  it('ignores SIDELOAD_BUILD values other than 1', () => {
    expect(loadConfig('0').extra.sideloadBuild).toBeUndefined();
  });

  it('drops Siri, CarPlay and the entitlements when SIDELOAD_BUILD=1', () => {
    const config = loadConfig('1');
    expect(queuePlayerOptions(config)).toMatchObject({ carplay: false, siri: false, chromecast: true });
    expect(config.ios.entitlements).toEqual({});
    expect(config.extra).toEqual({ router: {}, sideloadBuild: true });
  });

  it('still injects the ProGuard rules into expo-build-properties', () => {
    const config = loadConfig('1');
    const entry = config.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-build-properties');
    expect(entry[1].android.extraProguardRules).toEqual(expect.any(String));
  });
});
