import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (k: string) => (k in store ? store[k] : null)),
    setItem: jest.fn(async (k: string, v: string) => {
      store[k] = v;
    }),
    clear: jest.fn(async () => {
      Object.keys(store).forEach(k => delete store[k]);
    }),
  };
});
import {
  DAILY_NOTIFICATION_POOL,
  getLocalDateKey,
  pickDailyNotification,
} from '../src/utils/dailyNotificationScheduler';

describe('dailyNotificationScheduler', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('sends at most one notification per local day', async () => {
    const day1Morning = new Date(2026, 11, 16, 9, 0, 0);
    const day1Evening = new Date(2026, 11, 16, 20, 30, 0);

    const first = await pickDailyNotification(day1Morning);
    const second = await pickDailyNotification(day1Evening);

    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });

  it('shows every message once per cycle without repeating on consecutive days across reshuffles', async () => {
    const poolSize = DAILY_NOTIFICATION_POOL.length;
    expect(poolSize).toBeGreaterThanOrEqual(16);

    const cycle1Ids: string[] = [];
    let previousId: string | null = null;

    // Run 2 full cycles + 2 extra days
    for (let dayOffset = 0; dayOffset < poolSize * 2 + 2; dayOffset += 1) {
      const date = new Date(2026, 0, 1 + dayOffset, 10, 0, 0);
      const picked = await pickDailyNotification(date);
      expect(picked).not.toBeNull();
      if (!picked) continue;

      expect(picked.id).not.toBe(previousId);
      previousId = picked.id;

      if (dayOffset < poolSize) {
        cycle1Ids.push(picked.id);
      }
    }

    expect(new Set(cycle1Ids).size).toBe(poolSize);
  });

  it('preserves the Festival Promotion notification unchanged', () => {
    const festivalMsg = DAILY_NOTIFICATION_POOL.find(
      m => m.category === 'festival_promotion',
    );
    expect(festivalMsg).toEqual({
      id: 'fp_1',
      category: 'festival_promotion',
      title: 'Festival Season Is Here!',
      message:
        'Celebrate every festival with beautiful creative posts. Promote your business and connect with customers.',
    });
  });

  it('formats local date keys consistently', () => {
    const d = new Date(2026, 4, 5, 23, 59, 0);
    expect(getLocalDateKey(d)).toBe('2026-05-05');
  });
});
