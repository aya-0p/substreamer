jest.mock('../persistence/kvStorage', () => require('../persistence/__mocks__/kvStorage'));

import { filterBarStore } from '../filterBarStore';
import { initializeOfflineFilterBarSync, offlineModeStore } from '../offlineModeStore';

// Phase 5: the offline → filterBar subscription is no longer module-scope.
// Tests that exercise the sync must explicitly init it (idempotent).
let _filterBarSyncTeardown: (() => void) | null = null;

beforeAll(() => {
  _filterBarSyncTeardown = initializeOfflineFilterBarSync();
});

afterAll(() => {
  _filterBarSyncTeardown?.();
  _filterBarSyncTeardown = null;
});

beforeEach(() => {
  offlineModeStore.setState({ offlineMode: false, showInFilterBar: true, scrobbleWhileOffline: false });
  filterBarStore.setState({ downloadedOnly: false });
});

describe('offlineModeStore', () => {
  it('toggleOfflineMode flips from false to true', () => {
    offlineModeStore.getState().toggleOfflineMode();
    expect(offlineModeStore.getState().offlineMode).toBe(true);
  });

  it('toggleOfflineMode flips from true to false', () => {
    offlineModeStore.setState({ offlineMode: true });
    offlineModeStore.getState().toggleOfflineMode();
    expect(offlineModeStore.getState().offlineMode).toBe(false);
  });

  it('setOfflineMode sets directly', () => {
    offlineModeStore.getState().setOfflineMode(true);
    expect(offlineModeStore.getState().offlineMode).toBe(true);
  });

  it('setShowInFilterBar updates state', () => {
    offlineModeStore.getState().setShowInFilterBar(false);
    expect(offlineModeStore.getState().showInFilterBar).toBe(false);
  });

  it('does not scrobble while offline unless asked to', () => {
    expect(offlineModeStore.getInitialState().scrobbleWhileOffline).toBe(false);
  });

  it('setScrobbleWhileOffline updates state and is persisted', () => {
    offlineModeStore.getState().setScrobbleWhileOffline(true);
    expect(offlineModeStore.getState().scrobbleWhileOffline).toBe(true);
    const { partialize } = offlineModeStore.persist.getOptions();
    expect(partialize?.(offlineModeStore.getState())).toEqual({
      offlineMode: false,
      showInFilterBar: true,
      scrobbleWhileOffline: true,
    });
  });

  it('syncs downloadedOnly in filterBarStore when offlineMode changes', () => {
    offlineModeStore.getState().setOfflineMode(true);
    expect(filterBarStore.getState().downloadedOnly).toBe(true);
  });

  it('clears downloadedOnly when offlineMode goes false', () => {
    offlineModeStore.setState({ offlineMode: true });
    filterBarStore.setState({ downloadedOnly: true });
    offlineModeStore.getState().setOfflineMode(false);
    expect(filterBarStore.getState().downloadedOnly).toBe(false);
  });
});
