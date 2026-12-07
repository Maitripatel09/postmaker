import AsyncStorage from '@react-native-async-storage/async-storage';
import FastImage from 'react-native-fast-image';

export const ASSET_CONFIG = {
  catalogUrl:
    'https://cdn.jsdelivr.net/gh/Maitripatel09/digitalpost-assets@main/catalog.json',
  cloudinaryBase: 'https://res.cloudinary.com/aeonotef/image/upload',
  iconifyBase: 'https://api.iconify.design',
  cacheExpiryHours: 24,
};

export function cloudinaryUrl(
  path: string,
  opts?: { width?: number; quality?: string }
): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;

  const w = opts?.width ? `w_${opts.width},` : '';
  const q = `q_${opts?.quality ?? 'auto:best'},f_auto`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${ASSET_CONFIG.cloudinaryBase}/${w}${q}/${cleanPath}`;
}

export function iconifyUrl(set: string, icon: string): string {
  return `${ASSET_CONFIG.iconifyBase}/${set}/${icon}.svg`;
}

const SVG_CACHE_PREFIX = '@digitalpost_svg_';
const svgMemoryCache = new Map<string, string>();

/**
 * Fetches and caches an SVG string by URL to avoid duplicate downloads and support offline display.
 */
export async function fetchCachedSvg(url: string): Promise<string | null> {
  if (!url) return null;

  // 1. Check in-memory cache
  if (svgMemoryCache.has(url)) {
    return svgMemoryCache.get(url)!;
  }

  // 2. Check persistent AsyncStorage cache
  const storageKey = `${SVG_CACHE_PREFIX}${url}`;
  try {
    const cached = await AsyncStorage.getItem(storageKey);
    if (cached) {
      svgMemoryCache.set(url, cached);
      return cached;
    }
  } catch (err) {
    console.warn('[AssetCache] Failed to read SVG cache from storage:', err);
  }

  // 3. Fetch from remote
  try {
    const res = await fetch(url);
    if (res.ok) {
      const svgText = await res.text();
      svgMemoryCache.set(url, svgText);
      try {
        await AsyncStorage.setItem(storageKey, svgText);
      } catch {}
      return svgText;
    }
  } catch (netErr) {
    console.warn('[AssetCache] Network fetch failed for SVG:', url, netErr);
  }

  return null;
}

/**
 * Clears all asset caches including catalog and downloaded SVGs, plus FastImage disk cache.
 */
export async function clearAssetCache(): Promise<void> {
  try {
    svgMemoryCache.clear();
    const allKeys = await AsyncStorage.getAllKeys();
    const keysToRemove = allKeys.filter(
      key => key.startsWith('@digitalpost_catalog_') || key.startsWith('@digitalpost_svg_')
    );

    if (keysToRemove.length > 0) {
      await Promise.all(keysToRemove.map(k => AsyncStorage.removeItem(k)));
      console.log(`[AssetCache] Removed ${keysToRemove.length} cached asset keys.`);
    }

    try {
      FastImage.clearMemoryCache();
      await FastImage.clearDiskCache();
      console.log('[AssetCache] FastImage memory and disk caches cleared.');
    } catch {}
  } catch (error) {
    console.warn('[AssetCache] Failed to clear asset cache:', error);
  }
}
