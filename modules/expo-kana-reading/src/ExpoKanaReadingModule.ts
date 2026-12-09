import { requireNativeModule } from 'expo-modules-core';

export interface ExpoKanaReadingNativeModule {
  readingOf(text: string): string | null;
}

let module: ExpoKanaReadingNativeModule;

try {
  module = requireNativeModule('ExpoKanaReading');
} catch {
  console.warn(
    '[expo-kana-reading] Native module not found. ' +
      'Run `npx expo run:ios` or `npx expo run:android` to rebuild with the native module.'
  );

  module = {
    readingOf: () => null,
  };
}

export default module;
