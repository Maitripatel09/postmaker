import AsyncStorage from '@react-native-async-storage/async-storage';
import { ASSET_CONFIG } from './assets';
import { EXTRA_STICKER_CATEGORIES, EXTRA_STICKER_ITEMS } from './extraStickers';

export interface CatalogStickerCategory {
  id: string;
  name: string;
  emoji: string;
}

export interface CatalogStickerItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  source: 'iconify' | 'cloudinary';
  set?: string;
  icon?: string;
  cloudinaryPath?: string;
}

export interface CatalogBackgroundItem {
  id: string;
  name: string;
  category: string;
  cloudinaryPath: string;
}

export interface CatalogTemplateItem {
  id: string;
  title: string;
  category: string;
  tags?: string[];
  backgroundCloudinaryPath: string;
  textColor: string;
  defaultText: string;
}

export interface CatalogData {
  version: number;
  stickers: {
    categories: CatalogStickerCategory[];
    items: CatalogStickerItem[];
  };
  backgrounds: {
    items: CatalogBackgroundItem[];
  };
  templates: {
    items: CatalogTemplateItem[];
  };
}

const CATALOG_CACHE_KEY = '@digitalpost_catalog_v1';
const CACHE_EXPIRY_MS = ASSET_CONFIG.cacheExpiryHours * 60 * 60 * 1000;

interface CachedCatalogRecord {
  timestamp: number;
  data: CatalogData;
}

// In-memory cache for ultra-fast screen transitions
let memoryCatalog: CatalogData | null = null;

function mergeStickersIntoCatalog(data: CatalogData): CatalogData {
  const existingCategories = data?.stickers?.categories || [];
  const catMap = new Map<string, CatalogStickerCategory>();
  for (const cat of [...existingCategories, ...EXTRA_STICKER_CATEGORIES]) {
    if (!catMap.has(cat.id)) {
      catMap.set(cat.id, cat);
    }
  }

  const existingItems = data?.stickers?.items || [];
  const seenKeys = new Set<string>();
  const mergedItems: CatalogStickerItem[] = [];

  for (const item of [...existingItems, ...EXTRA_STICKER_ITEMS]) {
    const key =
      item.source === 'iconify' && item.set && item.icon
        ? `iconify:${item.set}:${item.icon}`
        : item.id;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      mergedItems.push(item);
    }
  }

  return {
    ...data,
    stickers: {
      categories: Array.from(catMap.values()),
      items: mergedItems,
    },
  };
}

/**
 * Loads catalog: checks in-memory cache, AsyncStorage cache, and falls back to network fetch.
 */
export async function fetchCatalog(forceRefresh = false): Promise<CatalogData | null> {
  if (!forceRefresh && memoryCatalog) {
    return memoryCatalog;
  }

  // 1. Check local persistent cache
  let cachedRecord: CachedCatalogRecord | null = null;
  try {
    const raw = await AsyncStorage.getItem(CATALOG_CACHE_KEY);
    if (raw) {
      cachedRecord = JSON.parse(raw);
    }
  } catch (err) {
    console.warn('[CatalogService] Failed to read AsyncStorage cache:', err);
  }

  const isCacheValid =
    cachedRecord &&
    cachedRecord.data &&
    Date.now() - cachedRecord.timestamp < CACHE_EXPIRY_MS;

  if (!forceRefresh && isCacheValid && cachedRecord) {
    memoryCatalog = mergeStickersIntoCatalog(cachedRecord.data);
    console.log('[CatalogService] Using fresh cached catalog.');
    return memoryCatalog;
  }

  // 2. Fetch fresh catalog from jsDelivr / GitHub CDN
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = setTimeout(() => controller?.abort(), 10000);

    const response = await fetch(ASSET_CONFIG.catalogUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data: CatalogData = await response.json();
      if (data && data.stickers && data.backgrounds) {
        const merged = mergeStickersIntoCatalog(data);
        memoryCatalog = merged;
        const newRecord: CachedCatalogRecord = {
          timestamp: Date.now(),
          data: merged,
        };
        await AsyncStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(newRecord));
        console.log(
          `[CatalogService] Catalog fetched & cached. Stickers: ${merged.stickers.items?.length || 0}, Backgrounds: ${merged.backgrounds.items?.length || 0}`
        );
        return merged;
      }
    } else {
      console.warn(`[CatalogService] CDN returned status ${response.status}`);
    }
  } catch (fetchErr) {
    console.warn('[CatalogService] Network fetch error:', fetchErr);
  }

  // 3. Fallback: if network failed but cache exists, return cached data
  if (cachedRecord && cachedRecord.data) {
    console.log('[CatalogService] Network failed, falling back to expired/existing cache.');
    memoryCatalog = mergeStickersIntoCatalog(cachedRecord.data);
    return memoryCatalog;
  }

  // 4. Fallback: use local fallback seed from bundled catalog if available
  try {
    const bundledCatalog = require('../catalog.json');
    if (bundledCatalog && bundledCatalog.stickers) {
      memoryCatalog = mergeStickersIntoCatalog(bundledCatalog);
      return memoryCatalog;
    }
  } catch {}

  return null;
}

/**
 * Gets sticker categories from the catalog.
 */
export async function getStickerCategories(): Promise<CatalogStickerCategory[]> {
  const catalog = await fetchCatalog();
  return catalog?.stickers?.categories || [];
}

/**
 * Gets stickers, optionally filtered by category and search query.
 */
export async function getStickers(
  categoryId?: string,
  query?: string
): Promise<CatalogStickerItem[]> {
  const catalog = await fetchCatalog();
  let items = catalog?.stickers?.items || [];

  if (categoryId && categoryId !== 'all') {
    const targetCat = categoryId.toLowerCase();
    items = items.filter(st => st.category.toLowerCase() === targetCat);
  }

  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    items = items.filter(
      st =>
        st.name.toLowerCase().includes(q) ||
        (st.tags && st.tags.some(tag => tag.toLowerCase().includes(q))) ||
        (st.icon && st.icon.toLowerCase().includes(q))
    );
  }

  return items;
}

/**
 * Gets backgrounds from the catalog.
 */
export async function getBackgrounds(): Promise<CatalogBackgroundItem[]> {
  const catalog = await fetchCatalog();
  return catalog?.backgrounds?.items || [];
}

/**
 * Gets templates from the catalog.
 */
export async function getTemplates(): Promise<CatalogTemplateItem[]> {
  const catalog = await fetchCatalog();
  return catalog?.templates?.items || [];
}

/**
 * Refreshes catalog by clearing cache and fetching fresh data from CDN.
 */
export async function refreshCatalog(): Promise<CatalogData | null> {
  memoryCatalog = null;
  await AsyncStorage.removeItem(CATALOG_CACHE_KEY);
  return fetchCatalog(true);
}

export const catalogService = {
  fetchCatalog,
  getStickerCategories,
  getStickers,
  getBackgrounds,
  getTemplates,
  refreshCatalog,
};

export default catalogService;
