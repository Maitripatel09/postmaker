import type { Template } from './templates';
import { FESTIVAL_KEYWORDS } from './festivalKeywords';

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
    title: 'Inspiring Posts',
    emoji: '🌟',
    pageTitle: 'All Inspiring Posts',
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
  if (!businessCategory) {
    return false;
  }

  const tokens = businessCategory
    .toLowerCase()
    .split(/[\s,/&-]+/)
    .filter(word => word.length > 2);

  const text = getTemplateSearchText(template);

  return tokens.some(token => text.includes(token));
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