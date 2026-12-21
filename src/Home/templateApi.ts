import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  backendToTemplate,
  isFestivalCategory,
  isVisibleFestivalTemplate,
  type Template,
} from './templates';

import {
  fetchAllTemplates,
  fetchTemplates,
  fetchTemplateCategories,
  createBackendTemplate,
  type FetchTemplatesParams,
} from '../api/templates';

import type { AppLanguage } from './templates';
export type { AppLanguage };

const PREFERRED_LANG_KEY = '@digitalpost_app_language';
const SELECTED_LANGUAGES_KEY = '@digitalpost_selected_languages';

export interface PaginatedTemplatesResult {
  templates: Template[];
  total: number;
  page: number;
  totalPages: number;
}

export interface UpcomingFestivalGroup {
  festivalKey: string;
  name: string;
  hindiName?: string;
  gujaratiName?: string;
  emoji?: string;
  category?: string;
  date: string;
  daysUntil: number;
  templateCount: number;
  templates: Template[];
}

/**
 * Detect generic greeting-card designs.
 *
 * This only removes greeting-card content.
 * Offers, discounts, sales and business promotions remain visible.
 */
function isAllowedTemplate(template: any): boolean {
  if (!template || typeof template !== 'object') return false;

  const searchableText = [
    template.title,
    template.name,
    template.festivalKey,
    template.catalogKey,
    template.category,
    template.backgroundUrl,
    template.imageUrl,
    template.background,
    ...(Array.isArray(template.tags) ? template.tags : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const isGreetingCard =
    /\bgreeting(?:s)?(?:[\s_-]*(?:card|cards|template|templates))?\b/i.test(
      searchableText,
    ) ||
    /\bwish(?:es)?[\s_-]*card(?:s)?\b/i.test(searchableText);

  return !isGreetingCard;
}

function removeGreetingTemplates(templates: any[]): any[] {
  return templates.filter(
    template =>
      isAllowedTemplate(template) &&
      isVisibleFestivalTemplate(template),
  );
}

const LANGUAGE_NAME_MAP: Record<string, AppLanguage> = {
  en: 'en',
  english: 'en',
  gu: 'gu',
  gujarati: 'gu',
  ગુજરાતી: 'gu',
  hi: 'hi',
  hindi: 'hi',
  हिन्दी: 'hi',
  mr: 'mr',
  marathi: 'mr',
  मराठी: 'mr',
  te: 'te',
  telugu: 'te',
  తెలుగు: 'te',
  kn: 'kn',
  kannada: 'kn',
  ಕನ್ನಡ: 'kn',
  bn: 'bn',
  bengali: 'bn',
  বাংলা: 'bn',
  ta: 'ta',
  tamil: 'ta',
  தமிழ்: 'ta',
  pa: 'pa',
  punjabi: 'pa',
  ਪੰਜਾਬੀ: 'pa',
  ml: 'ml',
  malayalam: 'ml',
  മലയാളം: 'ml',
  or: 'or',
  odia: 'or',
  ଓଡ଼ିଆ: 'or',
  as: 'as',
  assamese: 'as',
  অসমীয়া: 'as',
};

export function languageNameToCode(name?: string | null): AppLanguage {
  const normalized = String(name || '').trim().toLowerCase();
  return LANGUAGE_NAME_MAP[normalized] || 'en';
}

export async function hasSavedAppLanguage(): Promise<boolean> {
  try {
    const saved = await AsyncStorage.getItem(PREFERRED_LANG_KEY);
    return Boolean(saved);
  } catch {
    return false;
  }
}

export async function getPreferredAppLanguage(): Promise<AppLanguage> {
  try {
    const stored = await AsyncStorage.getItem(PREFERRED_LANG_KEY);

    if (stored === 'en' || stored === 'hi' || stored === 'gu') {
      return stored;
    }
  } catch {
    // Ignore storage read failure
  }

  return 'en';
}

export async function setPreferredAppLanguage(
  lang: AppLanguage,
): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFERRED_LANG_KEY, lang);
  } catch {
    // Ignore storage write failure
  }
}

export async function getStoredSelectedLanguages(): Promise<string[] | null> {
  try {
    const raw = await AsyncStorage.getItem(SELECTED_LANGUAGES_KEY);

    if (!raw) return null;

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export async function setStoredSelectedLanguages(
  languages: string[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      SELECTED_LANGUAGES_KEY,
      JSON.stringify(languages),
    );

    if (languages.length === 1) {
      await setPreferredAppLanguage(languageNameToCode(languages[0]));
    } else if (languages.length > 0) {
      const nonEnglish = languages.find(
        language => languageNameToCode(language) !== 'en',
      );

      await setPreferredAppLanguage(
        languages.includes('English')
          ? 'en'
          : languageNameToCode(nonEnglish || languages[0]),
      );
    }
  } catch {
    // Ignore storage write failure
  }
}

/**
 * Fetch all backend templates for a language.
 */
export async function fetchTemplatesByLanguage(
  lang: AppLanguage,
): Promise<Template[]> {
  const templates = await fetchAllTemplates({ language: lang });

  return removeGreetingTemplates(templates).map(template =>
    backendToTemplate(template, lang),
  );
}

/**
 * Fetch festival videos.
 */
export async function fetchFestivalVideosByLanguage(
  category: string,
  lang: AppLanguage,
): Promise<Template[]> {
  try {
    const templates = await fetchAllTemplates({
      language: lang,
      category,
      mediaType: 'video',
    });

    return removeGreetingTemplates(templates)
      .filter(
        template =>
          template.mediaType === 'video' &&
          String(template.category || '').trim().toLowerCase() ===
          category.trim().toLowerCase(),
      )
      .map(template => backendToTemplate(template, lang));
  } catch (error: unknown) {
    console.warn(
      'Festival video fetch error:',
      error instanceof Error ? error.message : error,
    );

    return [];
  }
}

/**
 * Fetch paginated Inspiring Posters & Videos templates from backend.
 */
export async function fetchInspiringTemplatesPage(params: {
  page?: number;
  limit?: number;
  category?: string;
  categories?: string[];
  mediaType?: 'image' | 'video';
  language?: AppLanguage;
  search?: string;
}): Promise<PaginatedTemplatesResult> {
  const language = params.language || 'en';
  const query: FetchTemplatesParams = {
    page: params.page ?? 1,
    limit: params.limit ?? 18,
    language,
    mediaType: params.mediaType,
    search: params.search?.trim() || undefined,
  };

  if (params.category && params.category !== 'All') {
    query.category = params.category;
    query.exactCategory = true;
  } else if (params.categories && params.categories.length > 0) {
    query.categories = params.categories.join(',');
  }

  const result = await fetchTemplates(query);
  const visible = removeGreetingTemplates(result.templates).map(item =>
    backendToTemplate(item, language),
  );

  return {
    templates: visible,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  };
}

/**
 * Fetch paginated templates strictly matching a business category (no cross-category fallback).
 */
export async function fetchBusinessCategoryTemplatesPage(params: {
  businessCategory: string;
  page?: number;
  limit?: number;
  mediaType?: 'image' | 'video';
  language?: AppLanguage;
  search?: string;
}): Promise<PaginatedTemplatesResult> {
  const cleanCategory = String(params.businessCategory || '').trim();
  if (!cleanCategory) {
    return { templates: [], total: 0, page: 1, totalPages: 1 };
  }

  const language = params.language || 'en';
  const result = await fetchTemplates({
    page: params.page ?? 1,
    limit: params.limit ?? 18,
    category: cleanCategory,
    exactCategory: true,
    mediaType: params.mediaType,
    language,
    search: params.search?.trim() || undefined,
  });

  const visible = removeGreetingTemplates(result.templates).map(item =>
    backendToTemplate(item, language),
  );

  return {
    templates: visible,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  };
}

/**
 * Fetch one backend page with filters and pagination.
 */
export async function fetchDynamicTemplates(
  params: FetchTemplatesParams = {},
): Promise<{
  templates: Template[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const language = params.language || 'en';
  const result = await fetchTemplates(params);

  const visibleTemplates = removeGreetingTemplates(result.templates);

  return {
    templates: visibleTemplates.map(template =>
      backendToTemplate(template, language),
    ),
    total: visibleTemplates.length,
    page: result.page,
    totalPages: result.totalPages,
  };
}

/**
 * Fetch all templates without pagination.
 * Excludes small lunar observances and generic greeting cards.
 */
export async function fetchAllDynamicTemplates(
  params: Omit<FetchTemplatesParams, 'page' | 'limit'> = {},
): Promise<Template[]> {
  const language = params.language || 'en';
  const templates = await fetchAllTemplates(params);

  return templates
    .filter(isAllowedTemplate)
    .filter(template => {
      const text = [
        template.title,
        template.name,
        template.festivalKey,
        template.catalogKey,
        ...(template.tags || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const majorPurnima =
        text.includes('guru purnima') ||
        text.includes('buddha purnima');

      return !(
        /(?:ekadashi|ekadasi|akadasi|aekadashi)/i.test(text) ||
        /(?:pradosh|prados|pradoshvrat|pradosvrat)/i.test(text) ||
        /(?:maha\s*)?shiv(?:a)?r(?:a)?tri/i.test(text) ||
        (!majorPurnima &&
          /(?:^|\s)(?:amavasya|amabashya|purnima|poornima)(?:\s|$)/i.test(
            text,
          ))
      );
    })
    .map(template => backendToTemplate(template, language));
}

/**
 * Fetch all template categories.
 */
export async function fetchCategories(): Promise<string[]> {
  try {
    const categories = await fetchTemplateCategories();

    return categories.filter(isFestivalCategory);
  } catch (error: unknown) {
    console.warn('fetchCategories error:', error);
    return [];
  }
}

/**
 * Add / Upload custom template to backend.
 */
export async function uploadCustomTemplate(data: {
  title: string;
  category: string;
  subCategory?: string;
  tags?: string[];
  backgroundUrl: string;
  defaultText?: string;
  defaultFontSize?: number;
}): Promise<Template> {
  const created = await createBackendTemplate(data);

  return backendToTemplate(created);
}

/**
 * Fetch today's live festival templates.
 * GET /api/templates/for-today
 */
export async function fetchTodayFestivalTemplates(
  lang: AppLanguage = 'en',
  dateKey?: string,
): Promise<{ events: string[]; templates: Template[] }> {
  try {
    const API = (await import('../api/api')).default;

    const res = await API.get('/api/templates/for-today', {
      params: { language: lang, date: dateKey },
    });

    const data = res?.data?.data || res?.data || {};

    const events: string[] = Array.isArray(data?.events)
      ? data.events
        .map((event: any) =>
          typeof event === 'string'
            ? event
            : event?.name || event?.title || '',
        )
        .filter(Boolean)
      : [];

    const rawTemplates = Array.isArray(data?.templates)
      ? data.templates
      : [];

    const converted = removeGreetingTemplates(rawTemplates).map(
      (item: any) => backendToTemplate(item, lang),
    );

    return {
      events,
      templates: converted,
    };
  } catch (error) {
    console.warn(
      '[templateApi] fetchTodayFestivalTemplates error:',
      error,
    );

    return { events: [], templates: [] };
  }
}

/**
 * Fetch backend templates for a specific festival key or name.
 */
export async function fetchTemplatesByFestival(
  festivalKeyOrName: string,
  lang: AppLanguage = 'en',
): Promise<Template[]> {
  const normKey = festivalKeyOrName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  if (!normKey) return [];

  const allTemplates = await fetchAllDynamicTemplates({
    language: lang,
  });

  return allTemplates.filter(template => {
    const catNorm = (template.category || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const keyNorm = (template.festivalKey || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const titleNorm = (template.title || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const tagNorms = (template.tags || []).map(tag =>
      tag.trim().toLowerCase().replace(/[^a-z0-9]/g, ''),
    );

    return (
      catNorm.includes(normKey) ||
      keyNorm.includes(normKey) ||
      titleNorm.includes(normKey) ||
      tagNorms.some(tag => tag.includes(normKey))
    );
  });
}

/**
 * Fetch templates for a custom user-defined festival.
 */
export async function fetchCustomFestivalTemplates(
  festivalName: string,
  keywords: string[] = [],
  lang: AppLanguage = 'en',
): Promise<Template[]> {
  const searchTerms = [festivalName, ...keywords]
    .map(keyword =>
      keyword.trim().toLowerCase().replace(/[^a-z0-9]/g, ''),
    )
    .filter(Boolean);

  const allTemplates = await fetchAllDynamicTemplates({
    language: lang,
  });

  return allTemplates.filter(template => {
    const fullText =
      `${template.title} ${template.category} ${template.festivalKey || ''
        } ${(template.tags || []).join(' ')}`
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

    return searchTerms.some(
      term => term.length > 2 && fullText.includes(term),
    );
  });
}

/**
 * Fetch upcoming festival groups.
 * GET /api/templates/upcoming-festivals
 */
export async function fetchUpcomingFestivalTemplates(
  days: number = 30,
  lang: AppLanguage = 'en',
): Promise<UpcomingFestivalGroup[]> {
  try {
    const API = (await import('../api/api')).default;

    const res = await API.get('/api/templates/upcoming-festivals', {
      params: { days, language: lang },
    });

    const festivals =
      res?.data?.data?.festivals ||
      res?.data?.festivals ||
      [];

    if (!Array.isArray(festivals)) {
      return [];
    }

    return festivals
      .filter(
        (group: any) => Boolean(group && typeof group === 'object'),
      )
      .map((group: any) => {
        const primaryEvent = Array.isArray(group.events)
          ? group.events[0]
          : null;

        const name = String(
          group.name ||
          group.festival ||
          primaryEvent?.name ||
          'Festival',
        ).trim();

        const rawTemplates = Array.isArray(group.templates)
          ? group.templates
          : [];

        const visibleTemplates = removeGreetingTemplates(rawTemplates);

        return {
          festivalKey: String(group.festivalKey || '').trim(),
          name,
          hindiName:
            group.hindiName ||
            primaryEvent?.hindiName ||
            undefined,
          gujaratiName:
            group.gujaratiName ||
            primaryEvent?.gujaratiName ||
            undefined,
          emoji:
            group.emoji ||
            primaryEvent?.emoji ||
            undefined,
          category:
            group.category ||
            primaryEvent?.category ||
            'Festival',
          date: String(group.date || '').slice(0, 10),
          daysUntil:
            typeof group.daysUntil === 'number'
              ? group.daysUntil
              : 0,
          templateCount: visibleTemplates.length,
          templates: visibleTemplates.map((item: any) =>
            backendToTemplate(item, lang),
          ),
        };
      });
  } catch (error) {
    console.warn(
      '[templateApi] fetchUpcomingFestivalTemplates error:',
      error,
    );

    return [];
  }
}