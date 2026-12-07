jest.mock('../api/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  API_BASE_URL: 'http://localhost:5000',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

import {
  backendToTemplate,
  getTemplatesForLanguage,
  TEMPLATES,
} from './templates';
import { getSectionTemplates } from './sections';
import {
  mergeUpcomingFestivals,
  getUpcomingFestivals,
  buildUpcomingFestivalsFromApiEvents,
  selectNextUniqueUpcomingFestivals,
  selectTodayFestivalFromUpcoming,
  getFestivalDateLabel,
  getFestivalTemplates,
  getLocalizedFestivalName,
  getFestivalArtworkUri,
} from './festivals';

describe('festival template catalog', () => {
  it('shows only festival artwork that has been supplied', () => {
    const expectedCounts: Record<string, number> = {
      Dhanteras: 4,
      Diwali: 8,
      'Kali Chaudas': 1,
      'Gujarati New Year': 1,
      Christmas: 4,
      'New Year': 6,
      'Makar Sankranti': 2,
      Holi: 1,
    };

    expect(TEMPLATES).toHaveLength(27);
    expect(new Set(TEMPLATES.map(template => template.category))).toEqual(
      new Set(Object.keys(expectedCounts)),
    );
    Object.entries(expectedCounts).forEach(([category, count]) => {
      expect(
        TEMPLATES.filter(template => template.category === category),
      ).toHaveLength(count);
    });
    expect(TEMPLATES.map(template => template.id)).not.toContain(
      'festival-upcoming-christmas-01',
    );
  });

  it('uses the bundled New Year artwork for the golden template', () => {
    const newYearTemplate = TEMPLATES.find(
      template => template.id === 'festival-upcoming-new-year-02',
    );
    const backendTemplate = backendToTemplate({
      catalogKey: 'festival-upcoming-new-year-02',
      title: 'New Year Poster 02',
      category: 'New Year',
      backgroundUrl: '/assets/templates/new-year-golden-02.jpg',
    });

    expect(newYearTemplate?.background).toEqual(
      require('../Image/templates/cebc33e1efc4f70a0132523f90cde51a.jpg'),
    );
    expect(backendTemplate.background).toEqual(newYearTemplate?.background);
  });

  it('only uses artwork belonging to the matching Christmas or New Year festival', () => {
    const christmasTemplate = backendToTemplate({
      id: 'christmas-art',
      festivalKey: 'christmas',
      title: 'Merry Christmas',
      category: 'Christmas',
      backgroundUrl: 'https://example.com/christmas.jpg',
    });
    const newYearTemplate = backendToTemplate({
      id: 'new-year-art',
      festivalKey: 'new-year',
      title: 'New Year Celebration',
      category: 'New Year',
      backgroundUrl: 'https://example.com/new-year.jpg',
    });
    const mismatchedTemplate = backendToTemplate({
      id: 'mismatched-art',
      festivalKey: 'christmas',
      title: 'New Year Celebration',
      category: 'New Year',
      backgroundUrl: 'https://example.com/mismatched.jpg',
    });

    expect(
      getFestivalArtworkUri('Merry Christmas', [
        newYearTemplate,
        christmasTemplate,
      ]),
    ).toBe('https://example.com/christmas.jpg');
    expect(
      getFestivalArtworkUri('English New Year', [
        christmasTemplate,
        mismatchedTemplate,
        newYearTemplate,
      ]),
    ).toBe('https://example.com/new-year.jpg');
    expect(
      getFestivalArtworkUri('Christmas', [newYearTemplate]),
    ).toBeUndefined();
  });

  it('localizes poster titles and greetings in the selected language', () => {
    const english = getTemplatesForLanguage('en');
    const hindi = getTemplatesForLanguage('hi');
    const gujarati = getTemplatesForLanguage('gu');

    expect(hindi[0].title).not.toBe(english[0].title);
    expect(hindi[0].text).not.toBe(english[0].text);
    expect(gujarati[0].title).not.toBe(english[0].title);
    expect(gujarati[0].text).not.toBe(english[0].text);
  });

  it('includes backend video media in the video section', () => {
    const video = backendToTemplate({
      id: 'holi-video-01',
      title: 'Holi Celebration',
      category: 'Holi',
      mediaType: 'video',
      backgroundUrl: 'https://example.com/holi.mp4',
    });

    expect(video.mediaUrl).toBe('https://example.com/holi.mp4');
    expect(getSectionTemplates('video', [video])).toEqual([video]);
    expect(
      getSectionTemplates('video', TEMPLATES).some(
        template => template.id === 'festival-upcoming-christmas-pinterest-04',
      ),
    ).toBe(true);
  });

  it('shows all future bundled festivals without a four-item cap', () => {
    const upcoming = getUpcomingFestivals(new Date(2026, 10, 23));

    expect(upcoming.length).toBeGreaterThan(7);
    expect(upcoming.every(festival => festival.date > '2026-11-23')).toBe(true);
    expect(upcoming.map(festival => festival.key)).toContain('christmas');
    expect(upcoming.map(festival => festival.key)).toContain('holi');
  });

  it('merges future backend events outside the bundled calendar', () => {
    const upcoming = mergeUpcomingFestivals(
      [
        { name: 'Christmas', date: '2026-12-26', category: 'Festival' },
        {
          name: 'Community Festival',
          date: '2028-04-03',
          category: 'Festival',
        },
        {
          name: 'Community Festival',
          date: '2029-04-03',
          category: 'Festival',
        },
      ],
      new Date(2026, 10, 23),
    );

    expect(upcoming.filter(festival => festival.name === 'Christmas')).toEqual([
      expect.objectContaining({ name: 'Christmas', date: '2026-12-26' }),
    ]);
    expect(upcoming).toContainEqual(
      expect.objectContaining({
        key: 'community-festival',
        name: 'Community Festival',
        date: '2028-04-03',
      }),
    );
    expect(
      upcoming.filter(festival => festival.name === 'Community Festival'),
    ).toHaveLength(2);
  });

  it('deduplicates Christmas and Merry Christmas, excludes Shortest Days of Year, handles Dec-Jan transition, and returns next 3', () => {
    const dec3 = new Date(2026, 11, 3);
    const dec16 = new Date(2026, 11, 16);
    const all = buildUpcomingFestivalsFromApiEvents(
      [
        {
          name: 'World AIDS Day',
          date: '2026-12-01',
          category: 'International Day',
        }, // passed
        {
          name: 'Shortest Day of Year',
          date: '2026-12-21',
          category: 'Festival',
        }, // excluded
        {
          name: 'Shortest Days of Year',
          date: '2026-12-22',
          category: 'Festival',
        }, // excluded
        { name: 'Christmas', date: '2026-12-25', category: 'Festival' },
        { name: 'Merry Christmas', date: '2026-12-25', category: 'Festival' },
        { name: 'Christmas', date: '2027-12-25', category: 'Festival' },
        { name: 'New Year', date: '2027-01-01', category: 'Festival' },
        { name: 'National Youth Day', date: '2027-01-12', category: 'Good to know' },
        { name: 'Makar Sankranti', date: '2027-01-14', category: 'Festival' },
        { name: 'Republic Day', date: '2027-01-26', category: 'National Day' },
      ],
      dec3,
    );

    expect(all.some(f => f.name.toLowerCase().includes('shortest'))).toBe(
      false,
    );
    expect(all.filter(f => f.date === '2026-12-25')).toHaveLength(1);

    const next3 = selectNextUniqueUpcomingFestivals(all, 3, dec3);
    expect(next3).toHaveLength(3);
    expect(next3.map(f => f.key)).toEqual([
      'christmas',
      'new-year',
      'national-youth-day',
    ]);
    expect(getFestivalDateLabel(next3[0], dec3)).toBe(
      '25 Dec 2026 · in 22 days',
    );
    expect(getFestivalDateLabel(next3[1], dec3)).toBe(
      '1 Jan 2027 · in 29 days',
    );
    expect(getLocalizedFestivalName(next3[0], 'hi')).toBe('क्रिसमस');
    expect(getLocalizedFestivalName(next3[0], 'gu')).toBe('નાતાલ');
    const fromDec16 = selectNextUniqueUpcomingFestivals(all, 3, dec16);
    expect(fromDec16.map(f => f.key)).toEqual([
      'christmas',
      'new-year',
      'national-youth-day',
    ]);
  });

  it('picks today festival from upcoming events list and matches both festivalKey and starter category templates', () => {
    const dec25 = new Date(2026, 11, 25);
    const events = buildUpcomingFestivalsFromApiEvents(
      [
        { name: 'Merry Christmas', date: '2026-12-25', category: 'Festival' },
        { name: 'New Year', date: '2027-01-01', category: 'Festival' },
      ],
      dec25,
    );

    const today = selectTodayFestivalFromUpcoming(events, [], dec25);
    expect(today?.key).toBe('christmas');

    const upcomingAfterToday = selectNextUniqueUpcomingFestivals(
      events,
      3,
      dec25,
    );
    expect(upcomingAfterToday.map(f => f.key)).toEqual(['new-year']);

    const autoTpl = backendToTemplate({
      id: 'auto-xmas',
      festivalKey: 'christmas',
      title: 'Merry Christmas Greeting',
      category: 'Festival',
      backgroundUrl: 'https://example.com/1.jpg',
    });
    const starterTpl = backendToTemplate({
      id: 'starter-xmas',
      title: 'Animated Christmas Tree',
      category: 'Christmas',
      backgroundUrl: 'https://example.com/2.gif',
    });

    const matched = getFestivalTemplates(today, [
      autoTpl,
      starterTpl,
      null as any,
    ]);
    expect(matched.map(t => t.id)).toEqual(
      expect.arrayContaining(['auto-xmas', 'starter-xmas']),
    );
  });
});
