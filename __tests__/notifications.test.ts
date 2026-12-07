import { PermissionsAndroid, Platform } from 'react-native';
import {
  initializeNotifications,
  registerDeviceForNotifications,
} from '../src/utils/notifications';

const mockOnMessage = jest.fn();
const mockGetToken = jest.fn();
const mockRequestPermission = jest.fn();
const mockCreateChannel = jest.fn();
const mockDisplayNotification = jest.fn();
const mockApiPost = jest.fn();

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  getMessaging: jest.fn(() => ({
    instance: true,
  })),
  getToken: jest.fn(() => mockGetToken()),
  requestPermission: jest.fn(() => mockRequestPermission()),
  onMessage: jest.fn((_messaging, callback) => mockOnMessage(callback)),
  AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2 },
}));

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: (...args: unknown[]) => mockCreateChannel(...args),
    displayNotification: (...args: unknown[]) => mockDisplayNotification(...args),
  },
  AndroidImportance: { HIGH: 4 },
}));

jest.mock('../src/api/api', () => ({
  __esModule: true,
  default: { post: mockApiPost },
}));

jest.mock('../src/utils/permissions', () => ({
  getAndroidApiLevel: jest.fn(() => 34),
}));

describe('push notifications', () => {
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'android',
    });
    mockCreateChannel.mockResolvedValue('festivals_channel');
    mockDisplayNotification.mockResolvedValue('notification-id');
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: originalPlatform,
    });
  });

  it('creates the festival channel and displays incoming foreground messages', async () => {
    let onMessage: ((message: { notification: { title: string; body: string } }) => Promise<void>) | undefined;
    mockOnMessage.mockImplementation(callback => {
      onMessage = callback;
      return jest.fn();
    });

    const unsubscribe = await initializeNotifications();
    await onMessage?.({
      notification: { title: 'Festival tomorrow', body: 'Create a post today.' },
    });

    expect(mockCreateChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'festivals_channel' }),
    );
    expect(mockDisplayNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Festival tomorrow',
        body: 'Create a post today.',
        android: expect.objectContaining({ channelId: 'festivals_channel' }),
      }),
    );
    expect(unsubscribe).toBeDefined();
  });

  it('does not register a token when notification permission is denied', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    jest
      .spyOn(PermissionsAndroid, 'request')
      .mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);

    await expect(registerDeviceForNotifications()).resolves.toBe(false);
    expect(mockGetToken).not.toHaveBeenCalled();
    expect(mockApiPost).not.toHaveBeenCalled();
  });
});
