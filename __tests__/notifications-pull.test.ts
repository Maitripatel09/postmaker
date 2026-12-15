import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../src/api/api';
import {
  fetchUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  fetchNotificationTypes,
  getCachedNotifications,
  cacheNotifications,
} from '../src/utils/notifications';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));
jest.mock('../src/api/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), patch: jest.fn() },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {},
  AndroidImportance: { HIGH: 4 },
}));

const mockGetItem = AsyncStorage.getItem as jest.Mock;
const mockSetItem = AsyncStorage.setItem as jest.Mock;
const mockApiGet = API.get as jest.Mock;
const mockApiPatch = API.patch as jest.Mock;

describe('pull-based notifications', () => {
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockGetItem.mockResolvedValue(null);
    mockSetItem.mockResolvedValue('OK');
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
  });

  it('fetchUserNotifications returns notifications and unread count', async () => {
    mockApiGet.mockResolvedValue({
      data: {
        notifications: [
          { _id: 'n1', type: 'welcome', title: 'Hi', body: 'Welcome', data: {}, read: false, readAt: null, createdAt: '2026-11-30T10:00:00Z' },
          { _id: 'n2', type: 'system_alert', title: 'Alert', body: 'System', data: {}, read: true, readAt: '2026-11-30T11:00:00Z', createdAt: '2026-11-30T11:00:00Z' },
        ],
        unreadCount: 1,
        total: 2,
      },
    });

    const result = await fetchUserNotifications({ limit: 50, skip: 0, unreadOnly: false });

    expect(mockApiGet).toHaveBeenCalledWith('/api/notifications/list', {
      params: { limit: 50, skip: 0, unreadOnly: false },
    });
    expect(result.notifications.length).toBe(2);
    expect(result.unreadCount).toBe(1);
    expect(result.total).toBe(2);
    expect(result.notifications[0].id).toBe('n1');
    expect(result.notifications[0].read).toBe(false);
  });

  it('fetchUserNotifications handles API errors gracefully', async () => {
    mockApiGet.mockRejectedValue(new Error('Network error'));

    const result = await fetchUserNotifications();

    expect(result.notifications).toEqual([]);
    expect(result.unreadCount).toBe(0);
    expect(result.total).toBe(0);
  });

  it('markNotificationRead calls PATCH and returns success', async () => {
    mockApiPatch.mockResolvedValue({ data: { success: true } });

    const result = await markNotificationRead('n1');

    expect(mockApiPatch).toHaveBeenCalledWith('/api/notifications/n1/read');
    expect(result).toBe(true);
  });

  it('markNotificationRead returns false on error', async () => {
    mockApiPatch.mockRejectedValue(new Error('Network error'));

    const result = await markNotificationRead('n1');

    expect(result).toBe(false);
  });

  it('markAllNotificationsRead calls PATCH and returns count', async () => {
    mockApiPatch.mockResolvedValue({ data: { markedCount: 3 } });

    const count = await markAllNotificationsRead();

    expect(mockApiPatch).toHaveBeenCalledWith('/api/notifications/read-all');
    expect(count).toBe(3);
  });

  it('fetchNotificationTypes returns available types', async () => {
    mockApiGet.mockResolvedValue({
      data: {
        types: [
          { key: 'welcome', label: 'Welcome Message' },
          { key: 'system_alert', label: 'System Alert' },
        ],
      },
    });

    const types = await fetchNotificationTypes();

    expect(mockApiGet).toHaveBeenCalledWith('/api/notifications/types');
    expect(types.length).toBe(2);
    expect(types[0].key).toBe('welcome');
  });

  it('getCachedNotifications returns cached list', async () => {
    const cached = [
      { id: 'n1', type: 'welcome', title: 'Hi', body: 'Welcome', data: {}, read: false, readAt: null, createdAt: '2026-11-30T10:00:00Z' },
    ];
    mockGetItem.mockResolvedValue(JSON.stringify(cached));

    const result = await getCachedNotifications();

    expect(mockGetItem).toHaveBeenCalledWith('@digitalpost_notifications_cache');
    expect(result).toEqual(cached);
  });

  it('cacheNotifications stores list in AsyncStorage', async () => {
    const notifications = [
      { id: 'n1', type: 'welcome', title: 'Hi', body: 'Welcome', data: {}, read: false, readAt: null, createdAt: '2026-11-30T10:00:00Z' },
    ];

    await cacheNotifications(notifications);

    expect(mockSetItem).toHaveBeenCalledWith(
      '@digitalpost_notifications_cache',
      JSON.stringify(notifications)
    );
  });

  it('getCachedNotifications returns empty array when nothing cached', async () => {
    mockGetItem.mockResolvedValue(null);

    const result = await getCachedNotifications();

    expect(result).toEqual([]);
  });
});
