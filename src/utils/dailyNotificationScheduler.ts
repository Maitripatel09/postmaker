import AsyncStorage from '@react-native-async-storage/async-storage';
import notificationPool from '../data/dailyNotifications.json';

export interface DailyNotificationMessage {
  id: string;
  category: string;
  title: string;
  message: string;
}

interface RotationState {
  lastSentDate: string | null;
  lastMessageId: string | null;
  queue: string[];
}

const STORAGE_KEY = '@digitalpost_daily_notif_state';

export const DAILY_NOTIFICATION_POOL: DailyNotificationMessage[] =
  notificationPool as DailyNotificationMessage[];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shuffleIds(ids: string[], avoidFirstId: string | null): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirstId && arr.length > 1 && arr[0] === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

async function loadState(): Promise<RotationState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lastSentDate:
          typeof parsed.lastSentDate === 'string' ? parsed.lastSentDate : null,
        lastMessageId:
          typeof parsed.lastMessageId === 'string'
            ? parsed.lastMessageId
            : null,
        queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      };
    }
  } catch {
    // Ignore storage parse errors and start fresh
  }
  return { lastSentDate: null, lastMessageId: null, queue: [] };
}

/**
 * Picks at most one notification per user per local calendar day.
 * Rotates through the entire pool before reshuffling, and never repeats
 * the same message on two consecutive days (including across reshuffles).
 */
export async function pickDailyNotification(
  now: Date = new Date(),
): Promise<DailyNotificationMessage | null> {
  if (DAILY_NOTIFICATION_POOL.length === 0) {
    return null;
  }

  const todayKey = getLocalDateKey(now);
  const state = await loadState();

  if (state.lastSentDate === todayKey) {
    return null;
  }

  const validIds = new Set(DAILY_NOTIFICATION_POOL.map(m => m.id));
  let queue = state.queue.filter(id => validIds.has(id));

  if (queue.length === 0) {
    queue = shuffleIds(
      DAILY_NOTIFICATION_POOL.map(m => m.id),
      state.lastMessageId,
    );
  } else if (
    state.lastMessageId &&
    queue[0] === state.lastMessageId &&
    queue.length > 1
  ) {
    const [first, second, ...rest] = queue;
    queue = [second, first, ...rest];
  }

  const [nextId, ...remainingQueue] = queue;
  const selected =
    DAILY_NOTIFICATION_POOL.find(m => m.id === nextId) ||
    DAILY_NOTIFICATION_POOL[0];

  const nextState: RotationState = {
    lastSentDate: todayKey,
    lastMessageId: selected.id,
    queue: remainingQueue,
  };

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  return selected;
}
