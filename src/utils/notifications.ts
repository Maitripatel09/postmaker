import { Platform, PermissionsAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { AndroidImportance } from '@notifee/react-native';
import API from '../api/api';
import { getAndroidApiLevel } from './permissions';

const FCM_TOKEN_STORAGE_KEY = '@digitalpost_fcm_token';
export const FESTIVALS_CHANNEL_ID = 'festivals_channel';

function getMessagingModule(): any {
  try {
    return require('@react-native-firebase/messaging');
  } catch (err) {
    console.warn('[Notifications] @react-native-firebase/messaging not available:', err);
    return null;
  }
}

function getFirebaseMessaging() {
  const mod = getMessagingModule();
  if (!mod) return { mod: null, instance: null };
  try {
    if (typeof mod.getMessaging === 'function') {
      return { mod, instance: mod.getMessaging() };
    }
    const legacy = mod.default || mod;
    if (typeof legacy === 'function') {
      return { mod, instance: legacy() };
    }
  } catch (err) {
    console.warn('[Notifications] Failed to get Firebase messaging instance:', err);
  }
  return { mod, instance: null };
}

/**
 * Ensures the high-importance Android notification channel exists.
 */
export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await notifee.createChannel({
      id: FESTIVALS_CHANNEL_ID,
      name: 'Festival & Daily Alerts',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });
  } catch (error) {
    console.warn('[Notifications] createChannel error:', error);
  }
}

/**
 * Displays a remote FCM notification locally (used for foreground messages).
 */
export async function displayRemoteNotification(remoteMessage: any): Promise<void> {
  try {
    await ensureNotificationChannel();
    const title =
      remoteMessage?.notification?.title ||
      remoteMessage?.data?.title ||
      'DigitalContent';
    const body =
      remoteMessage?.notification?.body ||
      remoteMessage?.data?.body ||
      '';

    if (!title && !body) return;

    await notifee.displayNotification({
      title,
      body,
      data: remoteMessage?.data || {},
      android: {
        channelId: FESTIVALS_CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        sound: 'default',
        pressAction: { id: 'default' },
      },
    });
  } catch (error) {
    console.warn('[Notifications] displayRemoteNotification error:', error);
  }
}

/**
 * Checks and requests Android 13+ POST_NOTIFICATIONS permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const api = getAndroidApiLevel();
  if (api < 33) {
    return true;
  }

  try {
    const postNotifPerm = 'android.permission.POST_NOTIFICATIONS' as any;
    const isGranted = await PermissionsAndroid.check(postNotifPerm);
    if (isGranted) return true;

    const result = await PermissionsAndroid.request(postNotifPerm, {
      title: 'Festival & Event Alerts',
      message:
        'Allow DigitalContent to send daily reminders about upcoming festivals and business tips.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not Now',
    });

    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch (error) {
    console.warn('[Notifications] POST_NOTIFICATIONS permission request error:', error);
    return false;
  }
}

/**
 * Retrieves the real native FCM registration token (never returns stale fake dev tokens).
 */
export async function getFcmToken(): Promise<string> {
  try {
    const { mod, instance } = getFirebaseMessaging();
    if (instance) {
      let realToken = '';
      if (typeof mod?.getToken === 'function') {
        realToken = await mod.getToken(instance);
      } else if (typeof instance.getToken === 'function') {
        realToken = await instance.getToken();
      }
      if (realToken && !realToken.startsWith('fcm_dev_') && !realToken.startsWith('fcm_fallback_')) {
        await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, realToken);
        return realToken;
      }
    }

    const cached = await AsyncStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    if (cached && !cached.startsWith('fcm_dev_') && !cached.startsWith('fcm_fallback_')) {
      return cached;
    }

    await AsyncStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    return '';
  } catch (error) {
    console.warn('[Notifications] getFcmToken error:', error);
    return '';
  }
}

async function syncTokenToBackend(token: string): Promise<boolean> {
  if (!token) return false;
  const res = await API.post('/auth/fcm-token', {
    token,
    fcmToken: token,
    platform: Platform.OS,
    apiLevel: getAndroidApiLevel(),
  });
  return Boolean(res.data?.success);
}

/**
 * Registers device notification token with the backend server (POST /auth/fcm-token)
 */
export async function registerDeviceForNotifications(): Promise<boolean> {
  try {
    await ensureNotificationChannel();
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      console.log('[Notifications] Notification permission not granted by user.');
      return false;
    }

    const token = await getFcmToken();
    if (!token) {
      console.warn('[Notifications] Real FCM token unavailable; skipping backend registration.');
      return false;
    }

    const saved = await syncTokenToBackend(token);
    if (saved) {
      console.log('[Notifications] Device successfully registered for push notifications.');
      return true;
    }
    return false;
  } catch (error: any) {
    console.warn('[Notifications] Device notification registration failed:', error?.message);
    return false;
  }
}

/**
 * Initializes the Android notification channel and foreground FCM listener.
 */
export async function initializeNotifications(): Promise<() => void> {
  await ensureNotificationChannel();
  const { mod, instance } = getFirebaseMessaging();
  const unsubscribers: Array<() => void> = [];

  if (instance) {
    const onMsgHandler = async (remoteMessage: any) => {
      console.log('[Notifications] Foreground FCM received:', remoteMessage?.notification?.title);
      await displayRemoteNotification(remoteMessage);
    };

    const unsubMessage =
      typeof mod?.onMessage === 'function'
        ? mod.onMessage(instance, onMsgHandler)
        : typeof instance.onMessage === 'function'
        ? instance.onMessage(onMsgHandler)
        : undefined;
    if (typeof unsubMessage === 'function') unsubscribers.push(unsubMessage);

    const onRefreshHandler = async (newToken: string) => {
      try {
        if (newToken) {
          await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, newToken);
          await syncTokenToBackend(newToken);
          console.log('[Notifications] Refreshed FCM token synced to backend.');
        }
      } catch (err: any) {
        console.warn('[Notifications] Token refresh sync failed:', err?.message);
      }
    };

    const unsubRefresh =
      typeof mod?.onTokenRefresh === 'function'
        ? mod.onTokenRefresh(instance, onRefreshHandler)
        : typeof instance.onTokenRefresh === 'function'
        ? instance.onTokenRefresh(onRefreshHandler)
        : undefined;
    if (typeof unsubRefresh === 'function') unsubscribers.push(unsubRefresh);
  }

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // Ignore cleanup errors
      }
    });
  };
}

/**
 * Sets up foreground notification display, token refresh sync, and initial registration.
 */
export function setupNotificationListeners(): () => void {
  let active = true;
  let cleanupFn: (() => void) | null = null;

  initializeNotifications()
    .then((unsub) => {
      if (active) {
        cleanupFn = unsub;
      } else {
        unsub();
      }
    })
    .catch((err) => console.warn('[Notifications] initializeNotifications error:', err));

  registerDeviceForNotifications();

  return () => {
    active = false;
    cleanupFn?.();
  };
}

/**
 * Registers the background/quit-state FCM handler (must be called in index.js).
 */
export function registerBackgroundNotificationHandler(): void {
  const { mod, instance } = getFirebaseMessaging();
  if (!instance) return;

  const bgHandler = async (remoteMessage: any) => {
    console.log('[Notifications] Background FCM received:', remoteMessage?.notification?.title);
    if (!remoteMessage?.notification && (remoteMessage?.data?.title || remoteMessage?.data?.body)) {
      await displayRemoteNotification(remoteMessage);
    }
  };

  if (typeof mod?.setBackgroundMessageHandler === 'function') {
    mod.setBackgroundMessageHandler(instance, bgHandler);
  } else if (typeof instance.setBackgroundMessageHandler === 'function') {
    instance.setBackgroundMessageHandler(bgHandler);
  }
}

// ============================================================================
// Pull-based notification API (in-app notification center)
// ============================================================================

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, any>;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

const NOTIFICATIONS_CACHE_KEY = '@digitalpost_notifications_cache';

/**
 * Fetches the authenticated user's notifications from the backend (pull).
 */
export async function fetchUserNotifications({
  limit = 50,
  skip = 0,
  unreadOnly = false,
}: {
  limit?: number;
  skip?: number;
  unreadOnly?: boolean;
} = {}): Promise<{ notifications: NotificationItem[]; unreadCount: number; total: number }> {
  try {
    const res = await API.get('/api/notifications/list', {
      params: { limit, skip, unreadOnly },
    });
    const data = res.data || {};
    return {
      notifications: (data.notifications || []).map((n: any) => ({
        id: n._id || n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data || {},
        read: n.read,
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
      unreadCount: data.unreadCount || 0,
      total: data.total || 0,
    };
  } catch (error: any) {
    console.warn('[Notifications] fetchUserNotifications error:', error?.message);
    return { notifications: [], unreadCount: 0, total: 0 };
  }
}

/**
 * Marks a single notification as read on the backend.
 */
export async function markNotificationRead(notificationId: string): Promise<boolean> {
  try {
    const res = await API.patch(`/api/notifications/${notificationId}/read`);
    return Boolean(res.data?.success);
  } catch (error: any) {
    console.warn('[Notifications] markNotificationRead error:', error?.message);
    return false;
  }
}

/**
 * Marks all notifications as read for the current user.
 */
export async function markAllNotificationsRead(): Promise<number> {
  try {
    const res = await API.patch('/api/notifications/read-all');
    return Number(res.data?.markedCount || 0);
  } catch (error: any) {
    console.warn('[Notifications] markAllNotificationsRead error:', error?.message);
    return 0;
  }
}

/**
 * Returns the available notification types from the backend.
 */
export async function fetchNotificationTypes(): Promise<
  { key: string; label: string }[]
> {
  try {
    const res = await API.get('/api/notifications/types');
    return res.data?.types || [];
  } catch (error: any) {
    console.warn('[Notifications] fetchNotificationTypes error:', error?.message);
    return [];
  }
}

/**
 * Reads the cached notifications from AsyncStorage.
 */
export async function getCachedNotifications(): Promise<NotificationItem[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATIONS_CACHE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Caches notifications to AsyncStorage for offline/realtime display.
 */
export async function cacheNotifications(notifications: NotificationItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATIONS_CACHE_KEY, JSON.stringify(notifications));
  } catch {
    // Ignore cache write errors
  }
}
