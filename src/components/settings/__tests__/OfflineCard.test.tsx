jest.mock('../../../store/persistence/kvStorage', () => require('../../../store/persistence/__mocks__/kvStorage'));
jest.mock('expo-router', () => ({ usePreventRemove: jest.fn() }));
jest.mock('../../../services/autoOfflineService', () => ({
  checkLocationPermission: jest.fn().mockResolvedValue(false),
  openAppSettings: jest.fn(),
  requestLocationPermission: jest.fn().mockResolvedValue(false),
}));
jest.mock('../../../hooks/useHomeWifiSetup', () => ({
  useHomeWifiSetup: () => ({
    currentSSID: null,
    ssidReadFailed: false,
    notOnWifi: false,
    refreshSSID: jest.fn(),
  }),
}));
jest.mock('../../BottomSheet', () => ({ BottomSheet: () => null }));

import { fireEvent, render } from '@testing-library/react-native';
import { Switch } from 'react-native';

import { offlineModeStore } from '../../../store/offlineModeStore';
import { OfflineCard } from '../OfflineCard';

beforeEach(() => {
  offlineModeStore.setState({
    offlineMode: false,
    showInFilterBar: true,
    scrobbleWhileOffline: false,
  });
});

describe('OfflineCard', () => {
  it('turns scrobbling in offline mode on and off without touching offline mode', async () => {
    const view = await render(<OfflineCard />);
    expect(view.getByText('Scrobble in Offline Mode')).toBeTruthy();

    // Rows in order: offline mode, scrobble in offline mode, show in filter bar, auto offline.
    const scrobbleSwitch = () => view.UNSAFE_getAllByType(Switch)[1];
    expect(scrobbleSwitch().props.value).toBe(false);

    await fireEvent(scrobbleSwitch(), 'valueChange', true);
    expect(offlineModeStore.getState().scrobbleWhileOffline).toBe(true);
    expect(scrobbleSwitch().props.value).toBe(true);

    await fireEvent(scrobbleSwitch(), 'valueChange', false);
    expect(offlineModeStore.getState().scrobbleWhileOffline).toBe(false);
    expect(offlineModeStore.getState().offlineMode).toBe(false);
  });
});
