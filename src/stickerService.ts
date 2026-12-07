import AsyncStorage from '@react-native-async-storage/async-storage';
import { cloudinaryUrl, iconifyUrl } from './assets';
import type { CatalogStickerItem } from './catalogService';

const RECENT_STICKERS_KEY = '@digitalpost_recent_stickers';
const FAVORITE_STICKERS_KEY = '@digitalpost_favorite_stickers';
const MAX_RECENT_COUNT = 20;

/**
 * Resolves full asset URL for an item depending on whether it comes from Iconify or Cloudinary.
 */
export function getStickerUrl(sticker: Partial<CatalogStickerItem> | any): string {
  if (!sticker) return '';

  if (sticker.source === 'cloudinary' && sticker.cloudinaryPath) {
    return cloudinaryUrl(sticker.cloudinaryPath);
  }

  if (sticker.source === 'iconify' || (!sticker.source && sticker.set && sticker.icon)) {
    const set = sticker.set || 'twemoji';
    const icon = sticker.icon || 'diya-lamp';
    return iconifyUrl(set, icon);
  }

  if (sticker.url) {
    return sticker.url;
  }

  return '';
}

/**
 * Retrieves the list of recently used sticker IDs (max 20).
 */
export async function getRecentStickers(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_STICKERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.warn('[StickerService] Failed to load recent stickers:', error);
    return [];
  }
}

/**
 * Adds a sticker ID to recently used stickers, maintaining max 20 limit.
 */
export async function addRecentSticker(id: string): Promise<void> {
  if (!id) return;
  try {
    const current = await getRecentStickers();
    const filtered = current.filter(existingId => existingId !== id);
    const updated = [id, ...filtered].slice(0, MAX_RECENT_COUNT);
    await AsyncStorage.setItem(RECENT_STICKERS_KEY, JSON.stringify(updated));
  } catch (error) {
    console.warn('[StickerService] Failed to save recent sticker:', error);
  }
}

/**
 * Retrieves the list of favorite sticker IDs.
 */
export async function getFavoriteStickers(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITE_STICKERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.warn('[StickerService] Failed to load favorites:', error);
    return [];
  }
}

/**
 * Toggles a sticker ID in the favorites list.
 */
export async function toggleFavoriteSticker(id: string): Promise<void> {
  if (!id) return;
  try {
    const current = await getFavoriteStickers();
    const exists = current.includes(id);
    const updated = exists ? current.filter(item => item !== id) : [...current, id];
    await AsyncStorage.setItem(FAVORITE_STICKERS_KEY, JSON.stringify(updated));
  } catch (error) {
    console.warn('[StickerService] Failed to toggle favorite:', error);
  }
}

export const stickerService = {
  getStickerUrl,
  getRecentStickers,
  addRecentSticker,
  getFavoriteStickers,
  toggleFavoriteSticker,
};

export default stickerService;
