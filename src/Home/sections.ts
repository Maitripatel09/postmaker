import type { AppLanguage, Template } from './templates';
import { FESTIVAL_KEYWORDS } from './festivalKeywords';

export type InspiringCategoryKey =
  | 'Good Morning'
  | 'Good Afternoon'
  | 'Good Evening'
  | 'Good Night'
  | 'Motivational Thoughts'
  | 'Good Thoughts'
  | 'Devotional'
  | 'Happy Sunday'
  | 'Sports';

export type InspiringCategoryMeta = {
  key: InspiringCategoryKey;
  emoji: string;
  labels: Partial<Record<AppLanguage, string>> & { en: string };
  aliases: string[];
};

export const INSPIRING_CATEGORIES: InspiringCategoryMeta[] = [
  {
    key: 'Good Morning',
    emoji: '🌅',
    labels: { en: 'Good Morning', hi: 'सुप्रभात', gu: 'સુપ્રભાત' },
    aliases: ['good morning', 'morning', 'suprabhat'],
  },
  {
    key: 'Good Afternoon',
    emoji: '☀️',
    labels: { en: 'Good Afternoon', hi: 'शुभ दोपहर', gu: 'શુભ બપોર' },
    aliases: ['good afternoon', 'afternoon'],
  },
  {
    key: 'Good Evening',
    emoji: '🌇',
    labels: { en: 'Good Evening', hi: 'शुभ संध्या', gu: 'શુભ સાંજ' },
    aliases: ['good evening', 'evening'],
  },
  {
    key: 'Good Night',
    emoji: '🌙',
    labels: { en: 'Good Night', hi: 'शुभ रात्रि', gu: 'શુભ રાત્રિ' },
    aliases: ['good night', 'night', 'shubh ratri'],
  },
  {
    key: 'Motivational Thoughts',
    emoji: '💪',
    labels: {
      en: 'Motivational Thoughts',
      hi: 'प्रेरणादायक विचार',
      gu: 'પ્રેરણાદાયક વિચારો',
    },
    aliases: ['motivational thoughts', 'motivational', 'motivation', 'inspirational'],
  },
  {
    key: 'Good Thoughts',
    emoji: '💭',
    labels: { en: 'Good Thoughts', hi: 'सुविचार', gu: 'સુવિચાર' },
    aliases: ['good thoughts', 'suvichar', 'thoughts', 'quotes'],
  },
  {
    key: 'Devotional',
    emoji: '🙏',
    labels: { en: 'Devotional', hi: 'भक्ति', gu: 'ભક્તિ' },
    aliases: ['devotional', 'bhakti', 'spiritual', 'god', 'temple', 'prayer'],
  },
  {
    key: 'Happy Sunday',
    emoji: '☕',
    labels: { en: 'Happy Sunday', hi: 'शुभ रविवार', gu: 'શુભ રવિવાર' },
    aliases: ['happy sunday', 'sunday'],
  },
  {
    key: 'Sports',
    emoji: '🏆',
    labels: { en: 'Sports', hi: 'खेल', gu: 'રમતગમત' },
    aliases: ['sports', 'sport', 'cricket', 'fitness', 'workout'],
  },
];

export const INSPIRING_CATEGORY_NAMES: InspiringCategoryKey[] =
  INSPIRING_CATEGORIES.map(item => item.key);

export type InspiringMediaFilter = 'all' | 'image' | 'video';

export function normalizeCategoryKey(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[&/,-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function getInspiringCategoryLabel(
  key: string,
  language: AppLanguage = 'en',
): string {
  const found = INSPIRING_CATEGORIES.find(
    item => item.key.toLowerCase() === String(key || '').trim().toLowerCase(),
  );
  if (!found) return key;
  return found.labels[language] || found.labels.en;
}

export type SectionKey =
  | 'business'
  | 'offers'
  | 'thoughts'
  | 'inspiring'
  | 'video'
  | (string & {});

export const SECTION_INFO: Record<
  string,
  { title: string; emoji: string; pageTitle: string }
> = {
  business: {
    title: 'Business Templates',
    emoji: '✨',
    pageTitle: 'All Business Templates',
  },
  offers: {
    title: 'Offers & Sales',
    emoji: '🏷️',
    pageTitle: 'All Offers & Sales Templates',
  },
  thoughts: {
    title: 'Good Thoughts',
    emoji: '💭',
    pageTitle: 'All Good Thoughts',
  },
  inspiring: {
    title: 'Inspiring Posters & Videos',
    emoji: '🎨',
    pageTitle: 'Inspiring Posters & Videos',
  },
  video: {
    title: 'Video Templates',
    emoji: '🎬',
    pageTitle: 'All Video Templates',
  },
};

export function getSectionInfo(key: string) {
  if (SECTION_INFO[key]) {
    return SECTION_INFO[key];
  }
  const formattedName = key
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
  return {
    title: `${formattedName} Templates`,
    emoji: '🎉',
    pageTitle: `All ${formattedName} Templates`,
  };
}

export function getTemplateSearchText(template?: Template | null): string {
  if (!template || typeof template !== 'object') {
    return '';
  }
  const tags = Array.isArray(template.tags) ? template.tags : [];
  return [template.title, template.category, template.festivalKey, ...tags]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function includesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some(keyword => text.includes(keyword));
}

// Shabd ni shuruat par match kare (e.g. "deal" ma "ideal" match na thay)
function hasWordStartingWith(text: string, keywords: readonly string[]): boolean {
  return keywords.some(keyword => {
    const pattern = new RegExp(`(^|[^a-z])${keyword}`);
    return pattern.test(text);
  });
}

export function isFestivalTemplate(template: Template): boolean {
  const text = getTemplateSearchText(template);
  const category = template.category.trim().toLowerCase();

  return (
    category.includes('diwali') ||
    category.includes('new year') ||
    category === 'newyear' ||
    includesAny(text, FESTIVAL_KEYWORDS)
  );
}

export function isThoughtsTemplate(template: Template): boolean {
  const text = getTemplateSearchText(template);

  return (
    template.category.toLowerCase() === 'good thoughts' ||
    includesAny(text, ['thoughts', 'good thoughts', 'quotes'])
  );
}

// Offers & Sales: offers, sales, hiring, jobs, coming soon badhu ek j section ma
const OFFER_KEYWORDS = [
  'offer',
  'discount',
  'sale',
  'deal',
  'hiring',
  'job',
  'vacancy',
  'recruit',
  'career',
  'coming soon',
  'comingsoon',
  'coming-soon',
];

function isOffersTemplate(template: Template): boolean {
  return hasWordStartingWith(getTemplateSearchText(template), OFFER_KEYWORDS);
}

function isInspiringTemplate(template: Template): boolean {
  return includesAny(getTemplateSearchText(template), ['inspir', 'motivat']);
}

function isVideoTemplate(template: Template): boolean {
  return (
    template.mediaType === 'video' ||
    template.tags.some(tag => tag.toLowerCase() === 'animated') ||
    includesAny(getTemplateSearchText(template), ['video'])
  );
}

function matchesBusinessCategory(
  template: Template,
  businessCategory?: string,
): boolean {
  const target = normalizeCategoryKey(businessCategory);
  if (!target) {
    return false;
  }

  const cat = normalizeCategoryKey(template.category);
  const subCat = normalizeCategoryKey(template.subCategory);
  if (cat === target || subCat === target) {
    return true;
  }

  const normalizedTags = Array.isArray(template.tags)
    ? template.tags.map(tag => normalizeCategoryKey(tag))
    : [];
  if (normalizedTags.includes(target)) {
    return true;
  }

  const tokens = target.split(' ').filter(word => word.length > 2);
  if (tokens.length === 0) {
    return false;
  }

  const searchable = [cat, subCat, ...normalizedTags]
    .filter(Boolean)
    .join(' ');
  return tokens.every(token => searchable.includes(token));
}

export const matchesExactBusinessCategory = matchesBusinessCategory;

export function matchesInspiringCategory(
  template: Template,
  selectedCategory?: string | null,
): boolean {
  if (!template) return false;

  const cat = normalizeCategoryKey(template.category);
  const subCat = normalizeCategoryKey(template.subCategory);
  const tags = Array.isArray(template.tags)
    ? template.tags.map(tag => normalizeCategoryKey(tag))
    : [];

  if (!selectedCategory || selectedCategory === 'All') {
    return INSPIRING_CATEGORIES.some(
      meta =>
        cat === normalizeCategoryKey(meta.key) ||
        subCat === normalizeCategoryKey(meta.key) ||
        meta.aliases.some(alias => cat === alias || subCat === alias || tags.includes(alias)),
    );
  }

  const targetMeta = INSPIRING_CATEGORIES.find(
    meta => normalizeCategoryKey(meta.key) === normalizeCategoryKey(selectedCategory),
  );
  const targetNorm = normalizeCategoryKey(selectedCategory);

  if (cat === targetNorm || subCat === targetNorm || tags.includes(targetNorm)) {
    return true;
  }

  if (targetMeta) {
    return targetMeta.aliases.some(
      alias => cat === alias || subCat === alias || tags.includes(alias),
    );
  }

  return false;
}

export function filterInspiringTemplates(
  templates: Template[],
  options: {
    category?: string | null;
    mediaFilter?: InspiringMediaFilter;
    search?: string;
  } = {},
): Template[] {
  const { category = 'All', mediaFilter = 'all', search = '' } = options;
  const searchNorm = search.trim().toLowerCase();

  return templates.filter(template => {
    if (!matchesInspiringCategory(template, category)) {
      return false;
    }

    if (mediaFilter === 'image' && template.mediaType === 'video') {
      return false;
    }

    if (mediaFilter === 'video' && template.mediaType !== 'video') {
      return false;
    }

    if (searchNorm && !getTemplateSearchText(template).includes(searchNorm)) {
      return false;
    }

    return true;
  });
}

export function getSectionTemplates(
  key: SectionKey,
  templates: Template[],
  businessCategory?: string,
): Template[] {
  switch (key) {
    case 'business': {
      const base = templates.filter(
        template => !isFestivalTemplate(template) && !isThoughtsTemplate(template),
      );

      // Profile ni business category na posts pehla, baaki pachhi
      return [...base].sort(
        (a, b) =>
          Number(matchesBusinessCategory(b, businessCategory)) -
          Number(matchesBusinessCategory(a, businessCategory)),
      );
    }

    case 'offers':
      return templates.filter(isOffersTemplate);

    case 'thoughts':
      return templates.filter(isThoughtsTemplate);

    case 'inspiring':
      return templates.filter(isInspiringTemplate);

    case 'video':
      return templates.filter(isVideoTemplate);

    default: {
      const normKey = (key as string).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      return templates.filter(t => {
        const catNorm = (t.category || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        const keyNorm = (t.festivalKey || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        const titleNorm = (t.title || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        const tagNorms = (t.tags || []).map(tag => tag.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));

        return (
          catNorm.includes(normKey) ||
          keyNorm.includes(normKey) ||
          titleNorm.includes(normKey) ||
          tagNorms.some(tag => tag.includes(normKey))
        );
      });
    }
  }
}

export type InspirationSubCategory =
  | 'All'
  | 'Good Morning'
  | 'Good Night'
  | 'Good Afternoon'
  | 'Good Evening'
  | 'Motivation'
  | 'Good Thoughts'
  | 'Devotional'
  | 'Other';

export const INSPIRATION_SUB_CATEGORIES: InspirationSubCategory[] = [
  'All',
  'Good Morning',
  'Good Night',
  'Good Afternoon',
  'Good Evening',
  'Motivation',
  'Good Thoughts',
  'Devotional',
  'Other',
];

const SUB_CATEGORY_PATTERNS: {
  category: InspirationSubCategory;
  keywords: string[];
}[] = [
  {
    category: 'Good Morning',
    keywords: ['good morning', 'suprabhat', 'subh prabhat'],
  },
  {
    category: 'Good Night',
    keywords: ['good night', 'shubh ratri', 'shubh raatri'],
  },
  {
    category: 'Good Afternoon',
    keywords: ['good afternoon'],
  },
  {
    category: 'Good Evening',
    keywords: ['good evening', 'shubh sandhya'],
  },
  {
    category: 'Motivation',
    keywords: ['motivation', 'motivational', 'prerna'],
  },
  {
    category: 'Good Thoughts',
    keywords: ['thought', 'quote', 'vichar'],
  },
  {
    category: 'Devotional',
    keywords: ['devotional', 'bhakti', 'bhagwan', 'mandir', 'god'],
  },
];

export function getInspirationSubCategory(template?: Template | null): InspirationSubCategory {
  if (!template) return 'Other';

  const categoryNorm = (template.category || '').trim().toLowerCase();
  const subCategoryNorm = (template.subCategory || '').trim().toLowerCase();
  const tagsNorm = Array.isArray(template.tags)
    ? template.tags.map(t => (t || '').trim().toLowerCase())
    : [];

  const existingMeta = [...tagsNorm, categoryNorm, subCategoryNorm].filter(Boolean);

  // Check category or tags exact/alias match first
  for (const item of SUB_CATEGORY_PATTERNS) {
    const targetNorm = item.category.toLowerCase();
    if (existingMeta.some(meta => meta === targetNorm || meta.includes(targetNorm))) {
      return item.category;
    }
  }

  // Keyword match in title and search text
  const title = (template.title || '').toLowerCase();
  const searchText = getTemplateSearchText(template).toLowerCase();
  const combined = `${title} ${searchText}`;

  for (const item of SUB_CATEGORY_PATTERNS) {
    if (item.keywords.some(kw => combined.includes(kw))) {
      return item.category;
    }
  }

  return 'Other';
}