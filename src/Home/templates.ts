import type { ImageSourcePropType } from 'react-native';
import type { BackendTemplate } from '../api/templates';
import { API_BASE_URL } from '../api/api';

export type AppLanguage =
  | 'en'
  | 'gu'
  | 'hi'
  | 'mr'
  | 'te'
  | 'kn'
  | 'bn'
  | 'ta'
  | 'pa'
  | 'ml'
  | 'or'
  | 'as';

export type Template = {
  id: string;
  title: string;
  category: string;
  subCategory?: string;
  festivalKey?: string;
  tags: string[];
  background: ImageSourcePropType | { uri: string };
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  thumbnailUrl?: string;
  text: string;
  textColor: string;
  fontSize: number;
};

type LocalizedCopy = {
  title: string;
  text: string;
};

type FestivalDefinition = {
  key: string;
  category: string;
  tags: string[];
  names: Partial<Record<AppLanguage, string>> & { en: string };
  colors: string[];
};

const TEMPLATES_PER_FESTIVAL = 8;

const FESTIVALS: FestivalDefinition[] = [
  {
    key: 'dhanteras',
    category: 'Dhanteras',
    tags: ['dhanteras', 'dhanvantari'],
    names: {
      en: 'Dhanteras',
      hi: 'धनतेरस',
      gu: 'ધનતેરસ',
    },
    colors: ['#FFD166', '#FFE7A3', '#F6BD60', '#FFF0C2'],
  },
  {
    key: 'diwali',
    category: 'Diwali',
    tags: ['diwali', 'deepavali', 'lakshmi'],
    names: {
      en: 'Diwali',
      hi: 'दीपावली',
      gu: 'દિવાળી',
    },
    colors: ['#FFE08A', '#FFC857', '#FFF0C2', '#F7C873'],
  },
  {
    key: 'kali-chaudas',
    category: 'Kali Chaudas',
    tags: ['kali chaudas', 'narak chaturdashi'],
    names: {
      en: 'Kali Chaudas',
      hi: 'नरक चतुर्दशी',
      gu: 'કાળી ચૌદશ',
    },
    colors: ['#FFD166', '#FFE7A3', '#F6BD60', '#FFF0C2'],
  },
  {
    key: 'gujarati-new-year',
    category: 'Gujarati New Year',
    tags: ['gujarati new year', 'bestu varas', 'nav varsh'],
    names: {
      en: 'Gujarati New Year',
      hi: 'गुजराती नववर्ष',
      gu: 'ગુજરાતી નવું વર્ષ',
    },
    colors: ['#FFD166', '#FFE7A3', '#F6BD60', '#FFF0C2'],
  },
  {
    key: 'bhai-dooj',
    category: 'Bhai Dooj',
    tags: ['bhai dooj', 'bhaubij'],
    names: {
      en: 'Bhai Dooj',
      hi: 'भाई दूज',
      gu: 'ભાઈબીજ',
    },
    colors: ['#FFB4A2', '#FFE0B5', '#F4A261', '#FFD6A5'],
  },
  {
    key: 'christmas',
    category: 'Christmas',
    tags: ['christmas', 'xmas', 'christmas offers', 'christmas sale'],
    names: {
      en: 'Christmas',
      hi: 'क्रिसमस',
      gu: 'નાતાલ',
    },
    colors: ['#FFE7A3', '#EAF4D3', '#FFD166', '#FFF0C2'],
  },
  {
    key: 'new-year',
    category: 'New Year',
    tags: ['new year', 'new beginnings', 'new year offers', 'new year sale'],
    names: {
      en: 'New Year',
      hi: 'नववर्ष',
      gu: 'નવું વર્ષ',
    },
    colors: ['#FFD166', '#FFE7A3', '#F7C873', '#FFF0C2'],
  },
  {
    key: 'sankranti',
    category: 'Makar Sankranti',
    tags: ['sankranti', 'uttarayan', 'makar'],
    names: {
      en: 'Makar Sankranti',
      hi: 'मकर संक्रांति',
      gu: 'ઉત્તરાયણ',
    },
    colors: ['#FFE08A', '#FFB703', '#FFF0C2', '#F4A261'],
  },
  {
    key: 'republic-day',
    category: 'Republic Day',
    tags: ['republic day', 'gantantra', 'tricolor'],
    names: {
      en: 'Republic Day',
      hi: 'गणतंत्र दिवस',
      gu: 'પ્રજાસત્તાક દિવસ',
    },
    colors: ['#FFFFFF', '#FFD7A1', '#D6F5D6', '#BDE0FE'],
  },
  {
    key: 'vasant-panchami',
    category: 'Vasant Panchami',
    tags: ['vasant panchami', 'basant'],
    names: {
      en: 'Vasant Panchami',
      hi: 'बसंत पंचमी',
      gu: 'વસંત પંચમી',
    },
    colors: ['#FFE08A', '#FFF0C2', '#F6BD60', '#FFE7A3'],
  },
  {
    key: 'womens-day',
    category: 'Women’s Day',
    tags: ['women’s day', "women's day", 'women day', 'mahila'],
    names: {
      en: 'Women’s Day',
      hi: 'महिला दिवस',
      gu: 'મહિલા દિવસ',
    },
    colors: ['#FFD6E7', '#FFE0B5', '#E7C6FF', '#FFF0C2'],
  },
  {
    key: 'holi',
    category: 'Holi',
    tags: ['holi', 'colors'],
    names: {
      en: 'Holi',
      hi: 'होली',
      gu: 'હોળી',
    },
    colors: ['#FFFFFF', '#FFE08A', '#FFC6FF', '#BDE0FE'],
  },
  {
    key: 'raksha-bandhan',
    category: 'Raksha Bandhan',
    tags: ['raksha bandhan', 'rakhi', 'brother sister'],
    names: {
      en: 'Raksha Bandhan',
      hi: 'रक्षाबंधन',
      gu: 'રક્ષાબંધન',
    },
    colors: ['#FFD6A5', '#FFC6FF', '#FFE7A3', '#F4A261'],
  },
  {
    key: 'janmashtami',
    category: 'Janmashtami',
    tags: ['janmashtami', 'krishna', 'kanha'],
    names: {
      en: 'Janmashtami',
      hi: 'जन्माष्टमी',
      gu: 'જન્માષ્ટમી',
    },
    colors: ['#87CEEB', '#FFD700', '#E6E6FA', '#FFF0C2'],
  },
  {
    key: 'ganesh-chaturthi',
    category: 'Ganesh Chaturthi',
    tags: ['ganesh chaturthi', 'ganpati', 'ganesh'],
    names: {
      en: 'Ganesh Chaturthi',
      hi: 'गणेश चतुर्थी',
      gu: 'ગણેશ ચતુર્થી',
    },
    colors: ['#FFB347', '#FFD166', '#FFCC99', '#FFF0C2'],
  },
  {
    key: 'navratri',
    category: 'Navratri',
    tags: ['navratri', 'garba', 'durga'],
    names: {
      en: 'Navratri',
      hi: 'नवरात्रि',
      gu: 'નવરાત્રી',
    },
    colors: ['#FF6B6B', '#FFD166', '#C77DFF', '#FF9F1C'],
  },
  {
    key: 'independence-day',
    category: 'Independence Day',
    tags: ['independence day', '15 august', 'freedom'],
    names: {
      en: 'Independence Day',
      hi: 'स्वतंत्रता दिवस',
      gu: 'સ્વતંત્રતા દિવસ',
    },
    colors: ['#FF9933', '#FFFFFF', '#138808', '#BDE0FE'],
  },
  {
    key: 'gandhi-jayanti',
    category: 'Gandhi Jayanti',
    tags: ['gandhi jayanti', '2 october', 'peace'],
    names: {
      en: 'Gandhi Jayanti',
      hi: 'गांधी जयंती',
      gu: 'ગાંધી જયંતિ',
    },
    colors: ['#FFFFFF', '#D6F5D6', '#FFE7A3', '#EAEAEA'],
  },
  {
    key: 'teachers-day',
    category: 'Teachers Day',
    tags: ['teachers day', 'teacher', 'education'],
    names: {
      en: 'Teachers Day',
      hi: 'शिक्षक दिवस',
      gu: 'શિક્ષક દિવસ',
    },
    colors: ['#BDE0FE', '#E7C6FF', '#FFF0C2', '#D6F5D6'],
  },
  {
    key: 'childrens-day',
    category: 'Children’s Day',
    tags: ['childrens day', "children's day", 'kids'],
    names: {
      en: 'Children’s Day',
      hi: 'बाल दिवस',
      gu: 'બાળ દિવસ',
    },
    colors: ['#FFC6FF', '#BDE0FE', '#FFE08A', '#D6F5D6'],
  },
  {
    key: 'yoga-day',
    category: 'International Yoga Day',
    tags: ['yoga day', 'yoga', 'fitness'],
    names: {
      en: 'International Yoga Day',
      hi: 'अंतरराष्ट्रीय योग दिवस',
      gu: 'આંતરરાષ્ટ્રીય યોગ દિવસ',
    },
    colors: ['#A8DADC', '#B7E4C7', '#D8F3DC', '#FFE7A3'],
  },
  {
    key: 'mothers-day',
    category: 'Mother’s Day',
    tags: ['mothers day', "mother's day", 'mom'],
    names: {
      en: 'Mother’s Day',
      hi: 'मातृ दिवस',
      gu: 'માતૃ દિવસ',
    },
    colors: ['#FFD6E7', '#FFC6FF', '#FFE0B5', '#FFF0C2'],
  },
  {
    key: 'fathers-day',
    category: 'Father’s Day',
    tags: ['fathers day', "father's day", 'dad'],
    names: {
      en: 'Father’s Day',
      hi: 'पितृ दिवस',
      gu: 'પિતૃ દિવસ',
    },
    colors: ['#BDE0FE', '#A2D2FF', '#D6F5D6', '#FFE7A3'],
  },
  {
    key: 'mens-day',
    category: 'Men’s Day',
    tags: ['mens day', "men's day", 'men day', 'purush'],
    names: {
      en: 'Men’s Day',
      hi: 'पुरुष दिवस',
      gu: 'પુરુષ દિવસ',
    },
    colors: ['#BDE0FE', '#A2D2FF', '#D6F5D6', '#FFE7A3'],
  },
];

/**
 * Asset names are retained for existing local festival artwork.
 * Greeting-card asset names are intentionally excluded.
 */
const FESTIVAL_IMAGE_NAMES: Record<string, string[]> = {
  dhanteras: [
    'dhanteras-gold-01',
    'dhanteras-diya-02',
    'dhanteras-kalash-03',
    'dhanteras-coins-05',
    'dhanteras-puja-06',
    'dhanteras-traditional-07',
  ],
  diwali: [
    'diwali-diya-01',
    'diwali-rangoli-02',
    'diwali-lakshmi-03',
    'diwali-fireworks-04',
    'diwali-lights-05',
    'diwali-traditional-06',
    'diwali-golden-07',
  ],
  'kali-chaudas': ['kali-chaudas-01'],
  'gujarati-new-year': [
    'bestu-varas-01',
    'bestu-varas-kalash-02',
    'bestu-varas-rangoli-03',
    'bestu-varas-diya-04',
    'bestu-varas-traditional-05',
    'bestu-varas-golden-07',
    'bestu-varas-family-08',
  ],
  'bhai-dooj': [
    'bhai-dooj-tilak-01',
    'bhai-dooj-sibling-02',
    'bhai-dooj-rakhi-03',
    'bhai-dooj-diya-04',
    'bhai-dooj-traditional-05',
    'bhai-dooj-puja-06',
    'bhai-dooj-golden-07',
  ],
  'new-year': [
    'new-year-fireworks-01',
    'new-year-golden-02',
    'new-year-celebration-03',
    'new-year-clock-04',
    'new-year-confetti-05',
    'new-year-elegant-06',
    'new-year-party-07',
  ],
  sankranti: [
    'sankranti-kite-01',
    'sankranti-uttarayan-02',
    'sankranti-sun-03',
    'sankranti-kites-04',
    'sankranti-festival-05',
    'sankranti-traditional-06',
    'sankranti-colorful-07',
  ],
  holi: [
    'holi-colors-01',
    'holi-gulal-02',
    'holi-pichkari-03',
    'holi-radha-krishna-04',
    'holi-colorful-05',
    'holi-festival-06',
    'holi-traditional-07',
  ],
};

function normalizeCategory(category: string): string {
  return category.trim().toLowerCase().replace(/[’‘]/g, "'");
}

const FESTIVAL_CATEGORIES = new Set(
  FESTIVALS.map(festival => normalizeCategory(festival.category)),
);

export function isFestivalCategory(category: string): boolean {
  if (!category) return false;

  const norm = normalizeCategory(category);

  if (FESTIVAL_CATEGORIES.has(norm)) return true;

  return (
    norm.includes('festival') ||
    norm.includes('day') ||
    norm.includes('jayanti') ||
    norm.includes('puja') ||
    norm.includes('vrat') ||
    norm.includes('diwali') ||
    norm.includes('holi') ||
    norm.includes('national') ||
    norm.includes('celebration') ||
    norm.includes('event')
  );
}

/**
 * Hide generic greeting-card templates.
 * Keep festival promotions, offers, discounts and sale designs.
 */
export function isVisibleFestivalTemplate(
  template: Pick<
    BackendTemplate,
    'catalogKey' | 'category'
  > & {
    isAutoGenerated?: boolean;
    title?: string;
    name?: string;
    tags?: string[];
    backgroundUrl?: string;
    imageUrl?: string;
  },
): boolean {
  if (!template) return false;

  const searchableText = [
    template.catalogKey,
    template.category,
    template.title,
    template.name,
    template.backgroundUrl,
    template.imageUrl,
    ...(template.tags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const isGreetingCard =
    /\bgreeting(?:s)?(?:[\s_-]*(?:card|cards|template|templates))?\b/i.test(
      searchableText,
    ) ||
    /\bwish(?:es)?[\s_-]*card(?:s)?\b/i.test(searchableText);

  if (isGreetingCard) return false;

  // Keep auto-generated festival templates.
  if (
    template.catalogKey &&
    template.catalogKey.startsWith('auto_')
  ) {
    return true;
  }

  return Boolean(template.category);
}

function imageUrl(id: string): string {
  return `${API_BASE_URL}/assets/templates/${id}.jpg`;
}

function resolveImageUrl(url: string): string {
  if (!url) return '';

  if (
    url.includes(':5000/static/templates/') ||
    url.includes(':5000/assets/templates/')
  ) {
    const assetPath = url.split(':5000')[1];
    return `${API_BASE_URL}${assetPath}`;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function deriveCloudinaryVideoThumbnail(videoUrl?: string): string | undefined {
  const url = String(videoUrl || '').trim();
  if (!url || !url.includes('res.cloudinary.com')) {
    return undefined;
  }
  if (url.includes('/image/upload/f_mp4/')) {
    return url
      .replace('/image/upload/f_mp4/', '/image/upload/f_jpg/')
      .replace(/\.[a-z0-9]{2,5}(\?.*)?$/i, '.jpg$1');
  }
  if (!url.includes('/video/upload/')) {
    return undefined;
  }
  const withStartOffset = url.includes('/video/upload/so_')
    ? url
    : url.replace('/video/upload/', '/video/upload/so_0/');
  return withStartOffset.replace(/\.[a-z0-9]{2,5}(\?.*)?$/i, '.jpg$1');
}

type TemplateSeed = {
  id: string;
  category: string;
  tags: string[];
  textColor: string;
  background?: ImageSourcePropType;
  backgroundUrl?: string;
  mediaType?: 'image' | 'video';
  translations: Partial<Record<AppLanguage, LocalizedCopy>> & { en: LocalizedCopy };
};

const LOCAL_TEMPLATE_BACKGROUNDS: Record<
  string,
  ImageSourcePropType
> = {
  'festival-upcoming-dhanteras-01': require('../Image/templates/493ee9e7c288d0893ecaba4f18d0a131.jpg'),
  'festival-upcoming-dhanteras-02': require('../Image/templates/540f8c19e2a98ccd3a5c1bd27e437aba.jpg'),
  'festival-upcoming-dhanteras-03': require('../Image/templates/b055cf6a-9f5e-4e24-bfdf-960e09395b7c.jpg'),
  'festival-upcoming-dhanteras-04': require('../Image/templates/dhanteras-coins.png'),

  'festival-upcoming-diwali-01': require('../Image/templates/14515.jpg'),
  'festival-upcoming-diwali-02': require('../Image/templates/19483801.jpg'),
  'festival-upcoming-diwali-03': require('../Image/templates/21091.jpg'),
  'festival-upcoming-diwali-04': require('../Image/templates/22298.jpg'),
  'festival-upcoming-diwali-05': require('../Image/templates/28594.jpg'),
  'festival-upcoming-diwali-06': require('../Image/templates/575d954e-5469-4fc5-b767-ada254189296.jpg'),
  'festival-upcoming-diwali-07': require('../Image/templates/64d6c73d8e579c6538be89287920cc6f.jpg'),
  'festival-upcoming-diwali-08': require('../Image/templates/diwali-rangoli.png'),

  'festival-upcoming-kali-chaudas-01': require('../Image/templates/WhatsApp Image 2026-10-31 at 12.49.00 PM.jpeg'),

  'festival-upcoming-gujarati-new-year-01': require('../Image/templates/saal-mubarak.png'),

  'festival-upcoming-new-year-01': require('../Image/templates/new-year-fireworks.png'),
  'festival-upcoming-new-year-02': require('../Image/templates/cebc33e1efc4f70a0132523f90cde51a.jpg'),
  'festival-upcoming-new-year-03': require('../Image/templates/download.png'),
  'festival-upcoming-new-year-04': require('../Image/templates/abf81f9862045e3ecafd1948ec7791ec.jpg'),
  'festival-upcoming-new-year-05': require('../Image/templates/videoframe_1949.png'),
  'festival-upcoming-new-year-06': require('../Image/templates/6a3913695c4d101062518c1a4412b246.jpg'),

  'festival-upcoming-sankranti-01': require('../Image/templates/a62bf926db23918a0705990e4165df13.jpg'),
  'festival-upcoming-sankranti-02': require('../Image/templates/b5c07cd80c73ac5e598f51199b498c52.jpg'),

  'festival-upcoming-holi-01': require('../Image/templates/d2f199815ae0184614c1ecbea842f8da.jpg'),
};

/**
 * Generate catalog slots for each festival.
 */
const TEMPLATE_SEEDS: TemplateSeed[] = FESTIVALS.flatMap(
  festival => {
    const imageNames = FESTIVAL_IMAGE_NAMES[festival.key] || [];

    return Array.from(
      { length: TEMPLATES_PER_FESTIVAL },
      (_, index) => {
        const number = String(index + 1).padStart(2, '0');
        const id = `festival-upcoming-${festival.key}-${number}`;

        return {
          id,
          category: festival.category,
          tags: [
            ...festival.tags,
            'festival',
            `design ${number}`,
            ...(imageNames[index] ? [imageNames[index]] : []),
          ],
          background: LOCAL_TEMPLATE_BACKGROUNDS[id],
          backgroundUrl: imageUrl(
            imageNames[index] || id,
          ),
          textColor:
            festival.colors[index % festival.colors.length],
          translations: {
            en: {
              title: `${festival.names.en} Poster ${number}`,
              text: `Warm wishes for ${festival.names.en}!`,
            },
            hi: {
              title: `${festival.names.hi} पोस्टर ${number}`,
              text: `${festival.names.hi} की हार्दिक शुभकामनाएं!`,
            },
            gu: {
              title: `${festival.names.gu} પોસ્ટર ${number}`,
              text: `${festival.names.gu} ની हार्दिक शुभकामનાઓ!`,
            },
          },
        };
      },
    );
  },
);

/**
 * Dummy/hardcoded festival seed templates removed so only genuine
 * MongoDB/Cloudinary templates are displayed.
 */
const AVAILABLE_TEMPLATE_SEEDS: TemplateSeed[] = [];

function toTemplate(
  seed: TemplateSeed,
  language: AppLanguage,
): Template {
  const localized = seed.translations[language] || seed.translations.en;

  return {
    id: seed.id,
    title: localized.title,
    category: seed.category,
    tags: seed.tags,
    background:
      seed.background ||
      { uri: seed.backgroundUrl || imageUrl(seed.id) },
    mediaType: seed.mediaType || 'image',
    mediaUrl:
      seed.mediaType === 'video'
        ? seed.backgroundUrl
        : undefined,
    text: localized.text,
    textColor: seed.textColor,
    fontSize: 30,
  };
}

export const TEMPLATES: Template[] =
  AVAILABLE_TEMPLATE_SEEDS.map(seed =>
    toTemplate(seed, 'en'),
  );

export function getTemplatesForLanguage(
  language: AppLanguage,
): Template[] {
  return AVAILABLE_TEMPLATE_SEEDS.map(seed =>
    toTemplate(seed, language),
  );
}

/**
 * Convert backend template into frontend Template format.
 */
export function backendToTemplate(
  bt: BackendTemplate,
  language: AppLanguage = 'en',
): Template {
  const safeBt: Partial<BackendTemplate> =
    bt && typeof bt === 'object' ? bt : {};

  const translations =
    safeBt.translations &&
    typeof safeBt.translations === 'object'
      ? safeBt.translations
      : undefined;

  const localized = (
    translations as Partial<Record<AppLanguage, any>> | undefined
  )?.[language];

  const backgroundUrl =
    localized?.backgroundUrl ||
    safeBt.backgroundUrl ||
    safeBt.imageUrl ||
    safeBt.background;

  const id = String(
    safeBt.catalogKey ||
      safeBt._id ||
      safeBt.id ||
      safeBt.title ||
      'template',
  );

  const resolvedBackground = backgroundUrl
    ? resolveImageUrl(String(backgroundUrl))
    : imageUrl(id);

  const explicitThumbnail = safeBt.thumbnailUrl
    ? resolveImageUrl(String(safeBt.thumbnailUrl))
    : undefined;
  const resolvedThumbnail =
    safeBt.mediaType === 'video'
      ? explicitThumbnail || deriveCloudinaryVideoThumbnail(resolvedBackground)
      : explicitThumbnail;

  const rawTitle = (localized?.title || safeBt.title || '').trim();
  const fallbackLabel =
    (safeBt.subCategory ? String(safeBt.subCategory).trim() : '') ||
    (safeBt.category ? String(safeBt.category).trim() : '') ||
    'Creative';
  const fallbackTitle = `${fallbackLabel} ${
    safeBt.mediaType === 'video' ? 'Video' : 'Post'
  }`;

  return {
    id,
    title: rawTitle || fallbackTitle,
    category: safeBt.category || 'Festival',
    subCategory: safeBt.subCategory ? String(safeBt.subCategory).trim() : undefined,
    festivalKey: safeBt.festivalKey,
    tags: Array.isArray(safeBt.tags)
      ? safeBt.tags
      : [],
    background:
      LOCAL_TEMPLATE_BACKGROUNDS[id] ||
      { uri: resolvedThumbnail || resolvedBackground },
    mediaType: safeBt.mediaType || 'image',
    mediaUrl:
      safeBt.mediaType === 'video'
        ? resolvedBackground
        : undefined,
    thumbnailUrl: resolvedThumbnail,
    text:
      localized?.defaultText ??
      safeBt.defaultText ??
      safeBt.text ??
      '',
    textColor:
      localized?.recommendedTextColor ||
      safeBt.recommendedTextColor ||
      safeBt.textColor ||
      '#FFFFFF',
    fontSize:
      safeBt.defaultFontSize ||
      safeBt.fontSize ||
      30,
  };
}

export default TEMPLATES;