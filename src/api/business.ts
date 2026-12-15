
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from './api';
import type { Business } from '../Profile/BusinessDetailsScreen';

const ACTIVE_BUSINESS_KEY_PREFIX = '@digitalcontent_active_business_v1_';
const ACTIVE_BUSINESS_GLOBAL_KEY = '@digitalcontent_active_business_current_v1';

type ActiveBusinessListener = (business: Business | null) => void;
const activeBusinessListeners = new Set<ActiveBusinessListener>();

function emitActiveBusiness(business: Business | null): void {
  activeBusinessListeners.forEach(listener => {
    try {
      listener(business);
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeActiveBusiness(
  listener: ActiveBusinessListener,
): () => void {
  activeBusinessListeners.add(listener);
  return () => {
    activeBusinessListeners.delete(listener);
  };
}

function getActiveBusinessStorageKey(userId?: string): string {
  return userId?.trim()
    ? `${ACTIVE_BUSINESS_KEY_PREFIX}${userId.trim()}`
    : ACTIVE_BUSINESS_GLOBAL_KEY;
}

export async function getActiveBusiness(
  userId?: string,
): Promise<Business | null> {
  try {
    const key = getActiveBusinessStorageKey(userId);
    const raw =
      (await AsyncStorage.getItem(key)) ??
      (userId ? await AsyncStorage.getItem(ACTIVE_BUSINESS_GLOBAL_KEY) : null);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.businessName) {
      return normalizeBusiness(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

export async function setActiveBusiness(
  business: Business | null,
  userId?: string,
): Promise<void> {
  const key = getActiveBusinessStorageKey(userId);
  try {
    if (!business) {
      await Promise.all([
        AsyncStorage.removeItem(key),
        AsyncStorage.removeItem(ACTIVE_BUSINESS_GLOBAL_KEY),
      ]);
      emitActiveBusiness(null);
      return;
    }
    const serialized = JSON.stringify(business);
    await AsyncStorage.setItem(key, serialized);
    await AsyncStorage.setItem(ACTIVE_BUSINESS_GLOBAL_KEY, serialized);
    emitActiveBusiness(business);
  } catch {
    emitActiveBusiness(business);
  }
}

type BusinessRecord = Partial<Business> & {
  _id?: string;
  id?: string;
};

type BusinessResponse = {
  success: boolean;
  message?: string;
  business?: BusinessRecord;
  businesses?: BusinessRecord[];
};

/**
 * Convert a MongoDB document into the frontend Business type.
 */
function normalizeBusiness(item: BusinessRecord): Business {
  const images = item.images ?? {};
  return {
    id: String(item._id ?? item.id ?? ''),
    businessName: item.businessName ?? '',
    tagline: (item as any).tagline ?? '',
    category: item.category ?? '',
    mobile: item.mobile ?? '',
    whatsapp: item.whatsapp ?? '',
    email: item.email ?? '',
    website: item.website ?? '',
    address: item.address ?? '',
    logo: item.logo ?? null,
    lightLogo: (item as any).lightLogo ?? item.logo ?? null,
    darkLogo: (item as any).darkLogo ?? images.darkLogo ?? null,
    lightWatermark: (item as any).lightWatermark ?? images.lightWatermark ?? item.logo ?? null,
    darkWatermark: (item as any).darkWatermark ?? images.darkWatermark ?? images.darkLogo ?? null,
    images,
    social: item.social ?? {},
  };
}

/**
 * Send only the supported business fields to the backend.
 * The frontend-only id field is excluded.
 */
function createBusinessPayload(business: Business) {
  return {
    businessName: business.businessName,
    tagline: business.tagline || '',
    category: business.category,
    mobile: business.mobile,
    whatsapp: business.whatsapp,
    email: business.email,
    website: business.website,
    address: business.address,
    logo: business.logo,
    lightLogo: business.lightLogo ?? business.logo,
    darkLogo: business.darkLogo ?? business.images?.darkLogo,
    lightWatermark: business.lightWatermark ?? business.images?.lightWatermark,
    darkWatermark: business.darkWatermark ?? business.images?.darkWatermark,
    images: business.images,
    social: business.social,
  };
}

/**
 * Validate the logged-in user's ID.
 */
function ensureUserId(userId: string): void {
  if (!userId?.trim()) {
    throw new Error('User ID is missing. Please log in again.');
  }
}

/**
 * Get all businesses.
 * GET /business?userId=...
 */
export async function getBusinesses(
  userId: string,
): Promise<Business[]> {
  ensureUserId(userId);

  const response = await API.get<BusinessResponse>('/business', {
    params: { userId },
  });

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? 'Could not load businesses.',
    );
  }

  return (response.data.businesses ?? []).map(normalizeBusiness);
}

/**
 * Create a business.
 * POST /business
 */
export async function createBusiness(
  userId: string,
  business: Business,
): Promise<Business> {
  ensureUserId(userId);

  const payload = createBusinessPayload(business);

  const response = await API.post<BusinessResponse>('/business', {
    ...payload,
    userId,
  });

  if (!response.data.success || !response.data.business) {
    throw new Error(
      response.data.message ?? 'Could not create business.',
    );
  }

  return normalizeBusiness(response.data.business);
}

/**
 * Update an existing business.
 * PUT /business/:id?userId=...
 */
export async function updateBusiness(
  userId: string,
  id: string,
  business: Business,
): Promise<Business> {
  ensureUserId(userId);

  if (!id?.trim()) {
    throw new Error('Business ID is missing.');
  }

  const payload = createBusinessPayload(business);

  const response = await API.put<BusinessResponse>(
    '/business/' + encodeURIComponent(id),
    payload,
    {
      params: { userId: userId },
    },
  );

  if (!response.data.success || !response.data.business) {
    throw new Error(
      response.data.message ?? 'Could not update business.',
    );
  }

  return normalizeBusiness(response.data.business);
}

/**
 * Delete a business.
 * DELETE /business/:id?userId=...
 */
export async function deleteBusiness(
  userId: string,
  id: string,
): Promise<void> {
  ensureUserId(userId);

  if (!id?.trim()) {
    throw new Error('Business ID is missing.');
  }

  const response = await API.delete<BusinessResponse>(
    '/business/' + encodeURIComponent(id),
    {
      params: { userId: userId },
    },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? 'Could not delete business.',
    );
  }
}