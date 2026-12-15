import type { Template } from './templates';
import {
  getInspirationSubCategory,
  getSectionTemplates,
  getTemplateSearchText,
  isFestivalTemplate,
} from './sections';

export type InspirationFilterCategory =
  | 'All'
  | 'Good Morning'
  | 'Good Afternoon'
  | 'Good Evening'
  | 'Good Night'
  | 'Motivation'
  | 'Good Thoughts'
  | 'Devotional'
  | 'Happy Sunday'
  | 'Sports'
  | 'Other';

export const ALL_INSPIRATION_FILTER_CATEGORIES: InspirationFilterCategory[] = [
  'All',
  'Good Morning',
  'Good Afternoon',
  'Good Evening',
  'Good Night',
  'Motivation',
  'Good Thoughts',
  'Devotional',
  'Happy Sunday',
  'Sports',
  'Other',
];

export function matchesInspirationFilterCategory(
  template: Template,
  filter: InspirationFilterCategory,
): boolean {
  if (!filter || filter === 'All') {
    return true;
  }
  const catNorm = (template.category || '').trim().toLowerCase();
  const tagsNorm = Array.isArray(template.tags)
    ? template.tags.map(t => (t || '').trim().toLowerCase())
    : [];

  if (filter === 'Happy Sunday') {
    return catNorm === 'happy sunday' || tagsNorm.includes('happy sunday') || tagsNorm.includes('sunday');
  }
  if (filter === 'Sports') {
    return catNorm === 'sports' || tagsNorm.includes('sports');
  }
  return getInspirationSubCategory(template) === filter;
}

export function isInspirationPoolTemplate(template?: Template | null): boolean {
  if (!template || isFestivalTemplate(template)) {
    return false;
  }
  const text = getTemplateSearchText(template);
  const category = (template.category || '').trim().toLowerCase();
  return (
    category.includes('inspir') ||
    category.includes('poster') ||
    category === 'happy sunday' ||
    category === 'sports' ||
    text.includes('inspir') ||
    text.includes('motivat') ||
    getInspirationSubCategory(template) !== 'Other'
  );
}

/**
 * Computes up to `limit` (default 12) related templates for an inspiring template
 * from already-loaded template arrays without making a new network call.
 *
 * - Prefers templates sharing the same sub-category, excluding the current template.
 * - If fewer than 2 templates share that sub-category, fills remaining slots
 *   from the broader inspiring pool.
 */
export function getRelatedInspirationTemplates(
  currentTemplate: Template | null | undefined,
  loadedTemplates: Template[],
  limit = 12,
): Template[] {
  if (
    !currentTemplate ||
    !Array.isArray(loadedTemplates) ||
    loadedTemplates.length === 0
  ) {
    return [];
  }

  const subCategory = getInspirationSubCategory(currentTemplate);
  const sectionPool = getSectionTemplates('inspiring', loadedTemplates);
  const broadenedPool = loadedTemplates.filter(isInspirationPoolTemplate);

  const inspiringPoolMap = new Map<string, Template>();
  [...sectionPool, ...broadenedPool].forEach(item => {
    if (item && item.id !== currentTemplate.id && !inspiringPoolMap.has(item.id)) {
      inspiringPoolMap.set(item.id, item);
    }
  });
  const inspiringPool = Array.from(inspiringPoolMap.values());

  const sameSubCategoryPool = loadedTemplates.filter(item => {
    if (!item || item.id === currentTemplate.id) {
      return false;
    }
    if (getInspirationSubCategory(item) !== subCategory) {
      return false;
    }
    if (subCategory === 'Other') {
      return isInspirationPoolTemplate(item);
    }
    return true;
  });

  const combined = new Map<string, Template>();
  sameSubCategoryPool.forEach(item => {
    if (combined.size < limit) {
      combined.set(item.id, item);
    }
  });

  if (sameSubCategoryPool.length < 2) {
    for (const item of inspiringPool) {
      if (combined.size >= limit) break;
      if (!combined.has(item.id)) {
        combined.set(item.id, item);
      }
    }
  }

  return Array.from(combined.values()).slice(0, limit);
}
