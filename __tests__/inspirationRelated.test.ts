import { getInspirationSubCategory } from '../src/Home/sections';
import {
  getRelatedInspirationTemplates,
  isInspirationPoolTemplate,
} from '../src/Home/inspirationRelated';
import type { Template } from '../src/Home/templates';

function makeTemplate(overrides: Partial<Template> & { id: string }): Template {
  return {
    title: 'Sample Poster',
    category: 'Inspiring',
    tags: [],
    background: { uri: 'https://example.com/poster.jpg' },
    text: '',
    textColor: '#FFFFFF',
    fontSize: 28,
    ...overrides,
  };
}

describe('Inspiration sub-category detection & related templates', () => {
  test('maps English and Gujarati keywords plus existing category/tags to sub-categories', () => {
    expect(
      getInspirationSubCategory(makeTemplate({ id: '1', title: 'Suprabhat Rose Wishes' })),
    ).toBe('Good Morning');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '2', title: 'Subh Prabhat Motivation' })),
    ).toBe('Good Morning');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '3', title: 'Shubh Raatri Peace' })),
    ).toBe('Good Night');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '4', title: 'Good Afternoon Tea' })),
    ).toBe('Good Afternoon');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '5', title: 'Shubh Sandhya Sunset' })),
    ).toBe('Good Evening');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '6', title: 'Prerna Daily Success' })),
    ).toBe('Motivation');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '7', title: 'Aaj No Vichar' })),
    ).toBe('Good Thoughts');
    expect(
      getInspirationSubCategory(makeTemplate({ id: '8', title: 'Somnath Mandir Bhakti' })),
    ).toBe('Devotional');
    expect(
      getInspirationSubCategory(
        makeTemplate({ id: '9', title: 'Sunrise Art', category: 'Good Morning' }),
      ),
    ).toBe('Good Morning');
    expect(
      getInspirationSubCategory(
        makeTemplate({ id: '10', title: 'Minimal Abstract Wallpaper', category: 'Inspiring' }),
      ),
    ).toBe('Other');
  });

  test('keeps "Other" templates in inspiring pool when category/tags indicate inspiring', () => {
    const otherInspiring = makeTemplate({
      id: 'other-1',
      title: 'Minimal Abstract Wallpaper',
      category: 'Inspiring',
    });
    expect(getInspirationSubCategory(otherInspiring)).toBe('Other');
    expect(isInspirationPoolTemplate(otherInspiring)).toBe(true);
  });

  test('returns up to 12 same sub-category templates and excludes current template', () => {
    const morningList = Array.from({ length: 15 }, (_, index) =>
      makeTemplate({
        id: `gm-${index}`,
        title: `Good Morning Greeting ${index}`,
        category: 'Good Morning',
      }),
    );
    const current = morningList[0];
    const related = getRelatedInspirationTemplates(current, morningList, 12);

    expect(related).toHaveLength(12);
    expect(related.some(t => t.id === current.id)).toBe(false);
    expect(related.every(t => getInspirationSubCategory(t) === 'Good Morning')).toBe(true);
  });

  test('fills from inspiring pool up to 12 when sub-category has fewer than 2 matches', () => {
    const current = makeTemplate({
      id: 'ga-1',
      title: 'Good Afternoon Vibes',
      category: 'Good Afternoon',
    });
    const inspiringExtras = Array.from({ length: 14 }, (_, index) =>
      makeTemplate({
        id: `gm-extra-${index}`,
        title: `Good Morning ${index}`,
        category: 'Good Morning',
      }),
    );

    const related = getRelatedInspirationTemplates(
      current,
      [current, ...inspiringExtras],
      12,
    );

    expect(related).toHaveLength(12);
    expect(related.some(t => t.id === current.id)).toBe(false);
  });
});
