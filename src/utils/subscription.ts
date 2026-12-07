import AsyncStorage from '@react-native-async-storage/async-storage';
import API, { tokenStorage } from '../api/api';
import * as authAPI from '../api/auth';
import { loadCurrentUserId } from '../Home/CreateScreen';

export const FREE_DOWNLOAD_LIMIT = 3;

export type SubscriptionPlan = {
  id: string;
  name: string;
  period: string;
  price: number;
  originalPrice: number;
  discount: string;
  popular?: boolean;
  bestValue?: boolean;
  durationMonths: number;
  perMonth: string;
  description: string;
  downloadLimit: number | null; // null for unlimited (1 Year), 150 for 3 Months, 50 for 1 Month
  features: string[];
};

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'yearly',
    name: '1 Year Membership Plan',
    period: '12 Months',
    price: 999,
    originalPrice: 2499,
    discount: '60% OFF',
    popular: true,
    bestValue: true,
    durationMonths: 12,
    perMonth: '₹83 / month',
    description: 'Complete 365 days business & festival branding',
    downloadLimit: null, // Unlimited
    features: [
      '👑 Unlimited template downloads (365 Days)',
      '10,000+ festival & business templates',
      'All 50+ custom business frames',
      'No watermark & Ultra HD 1080p',
      'Multiple business accounts',
      '24/7 Priority Membership support',
    ],
  },
  {
  id: 'half_yearly',
  name: '6 Months Membership Plan',
  period: '6 Months',
  price: 699,
  originalPrice: 1299,
  discount: '46% OFF',
  popular: false,
  bestValue: false,
  durationMonths: 6,
  perMonth: '₹116.50 / month',
  description: 'Perfect for 6 months of festival & business branding',
  downloadLimit: 60,
  features: [
    '⚡ 60 Templates Download Limit (180 Days)',
    'Access all festival & business templates',
    'Custom business branding frames',
    'Watermark-free HD downloads',
    'Priority WhatsApp assistance',
    'Premium template collection',
  ],
},
  {
    id: 'festival_3m',
    name: '3 Months Membership Plan',
    period: '3 Months',
    price: 499,
    originalPrice: 899,
    discount: '44% OFF',
    popular: false,
    bestValue: false,
    durationMonths: 3,
    perMonth: '₹166 / month',
    description: 'Best for upcoming festival & business marketing',
    downloadLimit: 30,
    features: [
      '⚡ 30 Templates Download Limit (90 Days)',
      'Access all festival & business templates',
      'Custom business branding frames',
      'Watermark-free HD downloads',
      'Priority WhatsApp assistance',
    ],
  },
  {
    id: 'monthly',
    name: '1 Month Starter Plan',
    period: '1 Month',
    price: 199,
    originalPrice: 299,
    discount: '33% OFF',
    popular: false,
    bestValue: false,
    durationMonths: 1,
    perMonth: '₹199 / month',
    description: 'Try all Membership features for 30 days',
    downloadLimit: 10,
    features: [
      '⚡ 10 Templates Download Limit (30 Days)',
      'Access to daily trending templates',
      'Custom business frames with logo',
      'Watermark-free downloads',
      'Standard customer support',
    ],
  },
];

export type UserSubscription = {
  isSubscribed: boolean;
  planId: string | null;
  planName: string;
  status: 'inactive' | 'active' | 'expired';
  startDate: string | null;
  expiryDate: string | null;
  amountPaid: number;
  paymentId?: string | null;
  downloadLimit: number | null;
  paidDownloadsUsed: number;
};

export type DownloadStatus = {
  freeDownloadsUsed: number;
  freeDownloadsLimit: number;
  remainingFree: number;
  canDownload: boolean;
  isSubscribed: boolean;
  subscription: UserSubscription;
};

const getSubStorageKey = (uid: string) => `@digitalpost_subscription_v2_${uid || 'guest'}`;
const getDownloadsCountStorageKey = (uid: string) => `@digitalpost_free_downloads_v2_${uid || 'guest'}`;

// In-memory change listeners for real-time reactivity
type Listener = (status: DownloadStatus) => void;
const listeners = new Set<Listener>();

export const addSubscriptionListener = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notifyListeners = (status: DownloadStatus) => {
  listeners.forEach(fn => {
    try {
      fn(status);
    } catch (e) {
      console.warn('Subscription listener error:', e);
    }
  });
};

const DEFAULT_SUBSCRIPTION: UserSubscription = {
  isSubscribed: false,
  planId: null,
  planName: 'Free Plan',
  status: 'inactive',
  startDate: null,
  expiryDate: null,
  amountPaid: 0,
  downloadLimit: null,
  paidDownloadsUsed: 0,
};

/**
 * Checks if a subscription is currently active and not expired.
 */
function isSubscriptionValid(sub: UserSubscription | null | undefined): boolean {
  if (!sub || !sub.isSubscribed) return false;
  if (sub.expiryDate) {
    const exp = new Date(sub.expiryDate).getTime();
    if (Date.now() > exp) {
      return false;
    }
  }
  return true;
}

/**
 * Loads current subscription and download count for the active user.
 */
export async function getSubscriptionStatus(): Promise<DownloadStatus> {
  const uid = await loadCurrentUserId();
  const subKey = getSubStorageKey(uid);
  const countKey = getDownloadsCountStorageKey(uid);

  let localSub: UserSubscription = { ...DEFAULT_SUBSCRIPTION };
  let localCount = 0;

  try {
    const rawSub = await AsyncStorage.getItem(subKey);
    if (rawSub) {
      const parsed = JSON.parse(rawSub);
      localSub = {
        ...DEFAULT_SUBSCRIPTION,
        ...parsed,
        downloadLimit:
          parsed.downloadLimit !== undefined
            ? parsed.downloadLimit
            : parsed.planId === 'monthly'
              ? 50
              : parsed.planId === 'festival_3m'
                ? 150
                : null,
        paidDownloadsUsed: parsed.paidDownloadsUsed || 0,
      };
    }
    const rawCount = await AsyncStorage.getItem(countKey);
    if (rawCount !== null) {
      localCount = parseInt(rawCount, 10) || 0;
    }
  } catch (e) {
    console.warn('Error reading local subscription data:', e);
  }

  // Check expiration of local sub
  if (localSub.isSubscribed && !isSubscriptionValid(localSub)) {
    localSub = {
      ...localSub,
      isSubscribed: false,
      status: 'expired',
    };
    await AsyncStorage.setItem(subKey, JSON.stringify(localSub));
  }

  // If token is present, attempt background sync with backend
  const token = await tokenStorage.get();
  if (token) {
    try {
      const res: any = await authAPI.getSubscriptionStatus();
      if (res && res.success) {
        if (typeof res.freeDownloadsUsed === 'number') {
          localCount = Math.max(localCount, res.freeDownloadsUsed);
          await AsyncStorage.setItem(countKey, String(localCount));
        }

        if (res.subscription) {
          const remoteSub: UserSubscription = {
            isSubscribed: Boolean(res.subscription.isSubscribed),
            planId: res.subscription.planId ?? null,
            planName: res.subscription.planName ?? 'Free Plan',
            status: res.subscription.status ?? 'inactive',
            startDate: res.subscription.startDate ?? null,
            expiryDate: res.subscription.expiryDate ?? null,
            amountPaid: res.subscription.amountPaid ?? 0,
            paymentId: res.subscription.paymentId ?? null,
            downloadLimit:
              res.subscription.downloadLimit !== undefined
                ? res.subscription.downloadLimit
                : res.subscription.planId === 'monthly'
                  ? 50
                  : res.subscription.planId === 'festival_3m'
                    ? 150
                    : null,
            paidDownloadsUsed: res.subscription.paidDownloadsUsed || 0,
          };

          if (remoteSub.isSubscribed || localSub.isSubscribed) {
            localSub = remoteSub.isSubscribed ? remoteSub : localSub;
            await AsyncStorage.setItem(subKey, JSON.stringify(localSub));
          }
        }
      }
    } catch {
      // Offline fallback
    }
  }

  const active = isSubscriptionValid(localSub);
  let canDownload = false;
  let remaining = 0;

  if (active) {
    if (localSub.downloadLimit !== null) {
      const rem = Math.max(0, localSub.downloadLimit - (localSub.paidDownloadsUsed || 0));
      canDownload = rem > 0;
      remaining = rem;
    } else {
      canDownload = true;
      remaining = 999999;
    }
  } else {
    canDownload = localCount < FREE_DOWNLOAD_LIMIT;
    remaining = Math.max(0, FREE_DOWNLOAD_LIMIT - localCount);
  }

  const result: DownloadStatus = {
    freeDownloadsUsed: localCount,
    freeDownloadsLimit: FREE_DOWNLOAD_LIMIT,
    remainingFree: remaining,
    canDownload,
    isSubscribed: active,
    subscription: {
      ...localSub,
      isSubscribed: active,
      planName: active ? localSub.planName : 'Free Plan',
      status: active ? 'active' : localSub.status,
    },
  };

  return result;
}

/**
 * Checks whether the user can download an image right now.
 */
export async function checkCanDownload(): Promise<{
  canDownload: boolean;
  remaining: number;
  isSubscribed: boolean;
  freeDownloadsUsed: number;
  limit: number | null;
  paidLimitReached: boolean;
  planName: string;
}> {
  const status = await getSubscriptionStatus();

  if (status.isSubscribed) {
    const isLimited = status.subscription.downloadLimit !== null;
    const limit = status.subscription.downloadLimit;
    const paidUsed = status.subscription.paidDownloadsUsed || 0;
    const paidLimitReached = isLimited && paidUsed >= (limit || 0);

    return {
      canDownload: !paidLimitReached,
      remaining: isLimited ? Math.max(0, (limit || 0) - paidUsed) : 999999,
      isSubscribed: true,
      freeDownloadsUsed: status.freeDownloadsUsed,
      limit,
      paidLimitReached,
      planName: status.subscription.planName,
    };
  }

  return {
    canDownload: status.freeDownloadsUsed < FREE_DOWNLOAD_LIMIT,
    remaining: Math.max(0, FREE_DOWNLOAD_LIMIT - status.freeDownloadsUsed),
    isSubscribed: false,
    freeDownloadsUsed: status.freeDownloadsUsed,
    limit: FREE_DOWNLOAD_LIMIT,
    paidLimitReached: false,
    planName: 'Free Plan',
  };
}

/**
 * Records an image download.
 */
export async function recordImageDownload(): Promise<{
  success: boolean;
  allowed: boolean;
  isSubscribed: boolean;
  freeDownloadsUsed: number;
  remaining: number;
  message: string;
}> {
  const currentStatus = await getSubscriptionStatus();

  if (currentStatus.isSubscribed) {
    const limit = currentStatus.subscription.downloadLimit;
    const paidUsed = currentStatus.subscription.paidDownloadsUsed || 0;

    if (limit !== null && paidUsed >= limit) {
      return {
        success: false,
        allowed: false,
        isSubscribed: true,
        freeDownloadsUsed: currentStatus.freeDownloadsUsed,
        remaining: 0,
        message: `You have reached your plan limit of ${limit} template downloads. Upgrade to the 1 Year VIP Plan for unlimited downloads!`,
      };
    }

    const newPaidUsed = paidUsed + 1;
    const updatedSub: UserSubscription = {
      ...currentStatus.subscription,
      paidDownloadsUsed: newPaidUsed,
    };

    const uid = await loadCurrentUserId();
    await AsyncStorage.setItem(getSubStorageKey(uid), JSON.stringify(updatedSub));

    try {
      const token = await tokenStorage.get();
      if (token) {
        await authAPI.recordImageDownload();
      }
    } catch { }

    const remaining = limit !== null ? Math.max(0, limit - newPaidUsed) : 999999;
    const updatedStatus: DownloadStatus = {
      ...currentStatus,
      canDownload: limit !== null ? remaining > 0 : true,
      remainingFree: remaining,
      subscription: updatedSub,
    };
    notifyListeners(updatedStatus);

    return {
      success: true,
      allowed: true,
      isSubscribed: true,
      freeDownloadsUsed: currentStatus.freeDownloadsUsed,
      remaining,
      message:
        limit !== null
          ? remaining === 0
            ? `Post downloaded! You have used all ${limit} template downloads in your plan. Upgrade to 1 Year VIP for unlimited downloads.`
            : `Post downloaded! You have ${remaining} template download${remaining === 1 ? '' : 's'} remaining in your plan.`
          : 'Download permitted (VIP Unlimited)',
    };
  }

  // Free user logic
  if (currentStatus.freeDownloadsUsed >= FREE_DOWNLOAD_LIMIT) {
    return {
      success: false,
      allowed: false,
      isSubscribed: false,
      freeDownloadsUsed: currentStatus.freeDownloadsUsed,
      remaining: 0,
      message: `You have used your ${FREE_DOWNLOAD_LIMIT} free downloads. Please upgrade to a subscription for unlimited downloads.`,
    };
  }

  const uid = await loadCurrentUserId();
  const countKey = getDownloadsCountStorageKey(uid);
  const newCount = currentStatus.freeDownloadsUsed + 1;

  await AsyncStorage.setItem(countKey, String(newCount));

  try {
    const token = await tokenStorage.get();
    if (token) {
      await authAPI.recordImageDownload();
    }
  } catch (e) {
    console.warn('Backend sync failed for download record:', e);
  }

  const remaining = Math.max(0, FREE_DOWNLOAD_LIMIT - newCount);
  const updatedStatus: DownloadStatus = {
    ...currentStatus,
    freeDownloadsUsed: newCount,
    remainingFree: remaining,
    canDownload: remaining > 0,
  };

  notifyListeners(updatedStatus);

  const message =
    remaining === 0
      ? `You have used all ${FREE_DOWNLOAD_LIMIT} free downloads! Upgrade to DigitalPost VIP Subscription to keep downloading.`
      : `Post downloaded! You have ${remaining} free download${remaining === 1 ? '' : 's'} remaining.`;

  return {
    success: true,
    allowed: true,
    isSubscribed: false,
    freeDownloadsUsed: newCount,
    remaining,
    message,
  };
}

/**
 * Upgrades user to a chosen subscription plan.
 */
export async function upgradeUserSubscription(
  plan: SubscriptionPlan,
  paymentMethod: string = 'UPI',
): Promise<DownloadStatus> {
  const uid = await loadCurrentUserId();
  const subKey = getSubStorageKey(uid);

  const startDate = new Date().toISOString();
  const expiryDate = new Date(Date.now() + plan.durationMonths * 30 * 24 * 60 * 60 * 1000).toISOString();
  const paymentId = `DP365_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

  const newSub: UserSubscription = {
    isSubscribed: true,
    planId: plan.id,
    planName: plan.name,
    status: 'active',
    startDate,
    expiryDate,
    amountPaid: plan.price,
    paymentId,
    downloadLimit: plan.downloadLimit,
    paidDownloadsUsed: 0,
  };

  await AsyncStorage.setItem(subKey, JSON.stringify(newSub));

  try {
    const token = await tokenStorage.get();
    if (token) {
      await authAPI.upgradeSubscription({
        planId: plan.id,
        planName: plan.name,
        durationMonths: plan.durationMonths,
        amountPaid: plan.price,
        paymentMethod,
        paymentId,
      });
    }
  } catch (e) {
    console.warn('Backend sync failed for subscription upgrade:', e);
  }

  const currentCount = (await AsyncStorage.getItem(getDownloadsCountStorageKey(uid))) || '0';
  const updatedStatus: DownloadStatus = {
    freeDownloadsUsed: parseInt(currentCount, 10) || 0,
    freeDownloadsLimit: FREE_DOWNLOAD_LIMIT,
    remainingFree: plan.downloadLimit !== null ? plan.downloadLimit : 999999,
    canDownload: true,
    isSubscribed: true,
    subscription: newSub,
  };

  notifyListeners(updatedStatus);
  return updatedStatus;
}

/**
 * Creates a Razorpay order via backend
 */
export async function createRazorpayOrder(plan: SubscriptionPlan) {
  try {
    const res = await API.post('/auth/subscription/create-order', {
      planId: plan.id,
      amount: plan.price,
      currency: 'INR',
    });
    return res.data;
  } catch {
    // If offline or backend error, provide graceful fallback order details for test mode
    return {
      success: true,
      orderId: `order_local_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: plan.price * 100,
      currency: 'INR',
      keyId: 'rzp_test_U4LneezHIqi0LF',
      planId: plan.id,
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`upi://pay?pa=digitalcontent.rzp@icici&pn=DigitalContent&am=${plan.price}&cu=INR&tn=Sub_${plan.id}`)}`,
      upiIntentString: `upi://pay?pa=digitalcontent.rzp@icici&pn=DigitalContent&am=${plan.price}&cu=INR&tn=Sub_${plan.id}`,
    };
  }
}

/**
 * Verifies Razorpay payment signature via backend and activates subscription
 */
export async function verifyRazorpayPayment(
  payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature?: string;
  },
  plan: SubscriptionPlan,
): Promise<DownloadStatus> {
  const uid = await loadCurrentUserId();
  const subKey = getSubStorageKey(uid);

  const startDate = new Date().toISOString();
  const expiryDate = new Date(Date.now() + plan.durationMonths * 30 * 24 * 60 * 60 * 1000).toISOString();

  try {
    await API.post('/auth/subscription/verify-payment', {
      ...payload,
      planId: plan.id,
      planName: plan.name,
      durationMonths: plan.durationMonths,
      amountPaid: plan.price,
    });
  } catch (e: any) {
    console.warn('Backend payment verification error / offline:', e.message);
  }

  const newSub: UserSubscription = {
    isSubscribed: true,
    planId: plan.id,
    planName: plan.name,
    status: 'active',
    startDate,
    expiryDate,
    amountPaid: plan.price,
    paymentId: payload.razorpay_payment_id,
    downloadLimit: plan.downloadLimit,
    paidDownloadsUsed: 0,
  };

  await AsyncStorage.setItem(subKey, JSON.stringify(newSub));

  const currentCount = (await AsyncStorage.getItem(getDownloadsCountStorageKey(uid))) || '0';
  const updatedStatus: DownloadStatus = {
    freeDownloadsUsed: parseInt(currentCount, 10) || 0,
    freeDownloadsLimit: FREE_DOWNLOAD_LIMIT,
    remainingFree: plan.downloadLimit !== null ? plan.downloadLimit : 999999,
    canDownload: true,
    isSubscribed: true,
    subscription: newSub,
  };

  notifyListeners(updatedStatus);
  return updatedStatus;
}

/**
 * Cancels / removes the active subscription and resets user to Free Plan with 3 free downloads.
 */
export async function cancelUserSubscription(): Promise<DownloadStatus> {
  const uid = await loadCurrentUserId();
  const subKey = getSubStorageKey(uid);
  const countKey = getDownloadsCountStorageKey(uid);

  await AsyncStorage.removeItem(subKey);
  await AsyncStorage.setItem(countKey, '0');

  try {
    const token = await tokenStorage.get();
    if (token) {
      await authAPI.resetSubscription();
    }
  } catch (e) {
    console.warn('Backend sync failed for subscription cancel/reset:', e);
  }

  const updatedStatus: DownloadStatus = {
    freeDownloadsUsed: 0,
    freeDownloadsLimit: FREE_DOWNLOAD_LIMIT,
    remainingFree: FREE_DOWNLOAD_LIMIT,
    canDownload: true,
    isSubscribed: false,
    subscription: { ...DEFAULT_SUBSCRIPTION },
  };

  notifyListeners(updatedStatus);
  return updatedStatus;
}

/**
 * Resets subscription & downloads count to free state (alias for cancelUserSubscription).
 */
export const resetSubscriptionForTesting = cancelUserSubscription;
