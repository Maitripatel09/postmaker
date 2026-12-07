import type { Template, AppLanguage } from './templates';
import { getTemplateSearchText } from './sections';
import {
  fetchUpcomingCalendarEvents,
  fetchCalendarEventsByYear,
  getCalendarEventEmoji,
  type TodayCalendarEvent,
} from '../api/templates';
import { fetchUpcomingFestivalTemplates } from './templateApi';

export type Festival = {
  key: string;
  name: string;
  hindiName?: string;
  gujaratiName?: string;
  emoji: string;
  date: string; // Local date, format YYYY-MM-DD
  keywords: string[];
  category?: string;
  templates?: Template[];
};

export type CalendarFestivalEvent = {
  id?: string;
  name: string;
  hindiName?: string;
  gujaratiName?: string;
  date: string;
  emoji?: string;
  category?: string;
  festivalKey?: string;
  templates?: Template[];
};

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const LOCALIZED_FESTIVAL_NAMES: Record<string, Record<AppLanguage, string>> = {
  christmas: { en: 'Christmas', hi: 'क्रिसमस', gu: 'નાતાલ' },
  'new-year': { en: 'New Year', hi: 'नववर्ष', gu: 'નવું વર્ષ' },
  'makar-sankranti': {
    en: 'Makar Sankranti',
    hi: 'मकर संक्रांति',
    gu: 'ઉત્તરાયણ',
  },
  lohri: { en: 'Lohri', hi: 'लोहड़ी', gu: 'લોહરી' },
  pongal: { en: 'Pongal', hi: 'पोंगल', gu: 'પોંગલ' },
  'national-youth-day': {
    en: 'National Youth Day',
    hi: 'राष्ट्रीय युवा दिवस',
    gu: 'રાષ્ટ્રીય યુવા દિવસ',
  },
  'republic-day': {
    en: 'Republic Day',
    hi: 'गणतंत्र दिवस',
    gu: 'પ્રજાસત્તાક દિવસ',
  },
  'independence-day': {
    en: 'Independence Day',
    hi: 'स्वतंत्रता दिवस',
    gu: 'સ્વાતંત્ર્ય દિવસ',
  },
  'vasant-panchami': {
    en: 'Vasant Panchami',
    hi: 'बसंत पंचमी',
    gu: 'વસંત પંચમી',
  },
  'maha-shivaratri': {
    en: 'Maha Shivaratri',
    hi: 'महाशिवरात्रि',
    gu: 'મહાશિવરાત્રિ',
  },
  holi: { en: 'Holi', hi: 'होली', gu: 'હોળી' },
  'rama-navami': { en: 'Ram Navami', hi: 'राम नवमी', gu: 'રામ નવમી' },
  'hanuman-jayanti': {
    en: 'Hanuman Jayanti',
    hi: 'हनुमान जयंती',
    gu: 'હનુમાન જયંતી',
  },
  'raksha-bandhan': { en: 'Raksha Bandhan', hi: 'रक्षा बंधन', gu: 'રક્ષાબંધન' },
  janmashtami: { en: 'Janmashtami', hi: 'जन्माष्टमी', gu: 'જન્માષ્ટમી' },
  'ganesh-chaturthi': {
    en: 'Ganesh Chaturthi',
    hi: 'गणेश चतुर्थी',
    gu: 'ગણેશ ચતુર્થી',
  },
  navratri: { en: 'Navratri', hi: 'नवरात्रि', gu: 'નવરાત્રિ' },
  'gandhi-jayanti': {
    en: 'Gandhi Jayanti',
    hi: 'गांधी जयंती',
    gu: 'ગાંધી જયંતી',
  },
  dussehra: { en: 'Dussehra', hi: 'दशहरा', gu: 'દશેરા' },
  'karwa-chauth': { en: 'Karwa Chauth', hi: 'करवा चौथ', gu: 'કરવા ચોથ' },
  dhanteras: { en: 'Dhanteras', hi: 'धनतेरस', gu: 'ધનતેરસ' },
  'kali-chaudas': { en: 'Kali Chaudas', hi: 'नरक चतुर्दशी', gu: 'કાળી ચૌદશ' },
  diwali: { en: 'Diwali', hi: 'दीपावली', gu: 'દિવાળી' },
  'gujarati-new-year': {
    en: 'Gujarati New Year',
    hi: 'गुजराती नववर्ष',
    gu: 'ગુજરાતી નવું વર્ષ',
  },
  'bhai-dooj': { en: 'Bhai Dooj', hi: 'भाई दूज', gu: 'ભાઈબીજ' },
  'guru-nanak-jayanti': {
    en: 'Guru Nanak Jayanti',
    hi: 'गुरु नानक जयंती',
    gu: 'ગુરુ નાનક જયંતી',
  },
  'womens-day': { en: "Women's Day", hi: 'महिला दिवस', gu: 'મહિલા દિવસ' },
  'mens-day': { en: "Men's Day", hi: 'पुरुष दिवस', gu: 'પુરુષ દિવસ' },
  'childrens-day': { en: "Children's Day", hi: 'बाल दिवस', gu: 'બાળ દિવસ' },
  'yoga-day': { en: 'Yoga Day', hi: 'योग दिवस', gu: 'યોગ દિવસ' },
};

const FESTIVAL_KEYWORDS_BY_KEY: Record<string, string[]> = {
  christmas: ['christmas', 'merry christmas', 'xmas', 'क्रिसमस', 'નાતાલ'],
  'new-year': ['new year', 'newyear', 'नववर्ष', 'નવું વર્ષ'],
  'makar-sankranti': [
    'makar sankranti',
    'makara sankranti',
    'sankranti',
    'uttarayan',
    'ઉત્તરાયણ',
  ],
  diwali: ['diwali', 'deepavali', 'lakshmi', 'दीपावली', 'દિવાળી'],
  dhanteras: ['dhanteras', 'dhanvantari', 'धनतेरस', 'ધનતેરસ'],
  'kali-chaudas': ['kali chaudas', 'narak chaturdashi'],
  'gujarati-new-year': [
    'gujarati new year',
    'bestu varas',
    'nav varsh',
    'saal mubarak',
  ],
  'bhai-dooj': ['bhai dooj', 'bhaiya dooj', 'bhaubij'],
  holi: ['holi', 'dhuleti', 'होली', 'હોળી'],
  'republic-day': ['republic day', 'gantantra'],
  'independence-day': ['independence day', '15 august'],
  'national-youth-day': ['national youth day', 'youth day', 'vivekananda'],
  lohri: ['lohri'],
  pongal: ['pongal'],
};

export function startOfDay(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') {
    return null;
  }
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function getRemainingDays(
  dateStr: string,
  now: Date = new Date(),
): number {
  const eventDate = parseLocalDate(dateStr);
  if (!eventDate) {
    return 0;
  }
  const today = startOfDay(now);
  return Math.round((eventDate.getTime() - today.getTime()) / 86400000);
}

/**
 * Normalizes festival names & aliases into a single canonical festival key
 * so "Christmas" and "Merry Christmas" (or localized variants) never create duplicates.
 */
export function normalizeFestivalKey(
  rawName?: string | null,
  rawKey?: string | null,
): string {
  const clean = String(rawName || '')
    .toLowerCase()
    .replace(/\*.*$/, '')
    .replace(/samvat|iskcon|smarta/gi, '')
    .replace(/[’‘]/g, "'")
    .trim();

  const keyInput = String(rawKey || '')
    .toLowerCase()
    .trim();

  const combined = `${clean} ${keyInput}`.trim();
  if (!combined) {
    return 'festival';
  }

  if (
    combined.includes('christmas') ||
    combined.includes('xmas') ||
    combined.includes('x-mas') ||
    combined.includes('क्रिसमस') ||
    combined.includes('નાતાલ')
  ) {
    return 'christmas';
  }
  if (
    combined.includes('gujarati new year') ||
    combined.includes('bestu varas') ||
    combined.includes('bestu varsh') ||
    combined.includes('saal mubarak') ||
    combined.includes('गुजराती नववर्ष') ||
    combined.includes('ગુજરાતી નવું વર્ષ')
  ) {
    return 'gujarati-new-year';
  }
  if (combined.includes('parsi new year') || combined.includes('navroz')) {
    return 'parsi-new-year';
  }
  if (
    combined.includes("new year's eve") ||
    combined.includes('new years eve')
  ) {
    return 'new-years-eve';
  }
  if (
    combined.includes('new year') ||
    combined.includes('newyear') ||
    combined.includes('नववर्ष') ||
    combined.includes('નવું વર્ષ')
  ) {
    return 'new-year';
  }
  if (
    combined.includes('diwali') ||
    combined.includes('deepavali') ||
    combined.includes('deepawali') ||
    combined.includes('दीपावली') ||
    combined.includes('દિવાળી')
  ) {
    return 'diwali';
  }
  if (
    combined.includes('holi') ||
    combined.includes('dhuleti') ||
    combined.includes('होली') ||
    combined.includes('હોળી')
  ) {
    return 'holi';
  }
  if (combined.includes('republic day') || combined.includes('gantantra')) {
    return 'republic-day';
  }
  if (combined.includes('independence day')) {
    return 'independence-day';
  }
  if (
    combined.includes('makar') ||
    combined.includes('sankranti') ||
    combined.includes('uttarayan') ||
    combined.includes('ઉત્તરાયણ')
  ) {
    return 'makar-sankranti';
  }
  if (combined.includes('lohri')) return 'lohri';
  if (combined.includes('pongal')) return 'pongal';
  if (combined.includes('national youth day')) return 'national-youth-day';
  if (combined.includes('dhanteras') || combined.includes('dhan teras'))
    return 'dhanteras';
  if (
    combined.includes('kali chaudas') ||
    combined.includes('narak chaturdashi')
  )
    return 'kali-chaudas';
  if (combined.includes('govardhan') || combined.includes('annakut'))
    return 'govardhan-puja';
  if (
    combined.includes('bhai dooj') ||
    combined.includes('bhaiya dooj') ||
    combined.includes('bhaubij')
  )
    return 'bhai-dooj';
  if (combined.includes('raksha bandhan') || combined.includes('rakhi'))
    return 'raksha-bandhan';
  if (combined.includes('janmashtami')) return 'janmashtami';
  if (combined.includes('ganesh chaturthi') || combined.includes('vinayaka'))
    return 'ganesh-chaturthi';
  if (combined.includes('shivaratri')) return 'maha-shivaratri';
  if (combined.includes('navratri')) return 'navratri';
  if (combined.includes('dussehra') || combined.includes('vijayadashami'))
    return 'dussehra';
  if (combined.includes('ram navami') || combined.includes('rama navami'))
    return 'rama-navami';
  if (combined.includes('hanuman jayanti')) return 'hanuman-jayanti';
  if (combined.includes('gudi padwa')) return 'gudi-padwa';
  if (
    combined.includes('vasant panchami') ||
    combined.includes('basant panchami')
  )
    return 'vasant-panchami';
  if (combined.includes('gandhi jayanti')) return 'gandhi-jayanti';
  if (combined.includes('guru nanak')) return 'guru-nanak-jayanti';
  if (combined.includes('mahavir jayanti')) return 'mahavir-jayanti';
  if (combined.includes('buddha purnima')) return 'buddha-purnima';
  if (
    combined.includes("women's day") ||
    combined.includes('womens day') ||
    combined.includes('women day')
  )
    return 'womens-day';
  if (
    combined.includes("men's day") ||
    combined.includes('mens day') ||
    combined.includes('men day')
  )
    return 'mens-day';
  if (combined.includes("children's day") || combined.includes('childrens day'))
    return 'childrens-day';
  if (combined.includes("mother's day") || combined.includes('mothers day'))
    return 'mothers-day';
  if (combined.includes("father's day") || combined.includes('fathers day'))
    return 'fathers-day';
  if (combined.includes("teacher's day") || combined.includes('teachers day'))
    return 'teachers-day';
  if (combined.includes('yoga day')) return 'yoga-day';
  if (combined.includes('eid-e-milad') || combined.includes('milad un nabi'))
    return 'eid-e-milad';
  if (combined.includes('bakrid') || combined.includes('eid al-adha'))
    return 'bakrid';
  if (combined.includes('karwa chauth') || combined.includes('karva chauth'))
    return 'karwa-chauth';
  if (combined.includes('shortest day') || combined.includes('shortest-day'))
    return 'shortest-day-of-year';

  const slug = clean.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug) {
    return slug;
  }
  const keySlug = keyInput.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return keySlug || 'festival';
}

export function isExcludedDashboardFestival(
  name?: string | null,
  key?: string | null,
): boolean {
  const canonicalKey = normalizeFestivalKey(name, key);
  if (
    canonicalKey === 'shortest-day-of-year' ||
    canonicalKey === 'shortest-days-of-year'
  ) {
    return true;
  }
  const lower = String(name || '').toLowerCase();
  const majorPurnimaFestival =
    lower.includes('guru purnima') ||
    lower.includes('buddha purnima');
  return (
    /shortest\s+days?\s+of\s+(the\s+)?year/i.test(lower) ||
    /(?:ekadashi|ekadasi|akadasi|aekadashi)/i.test(lower) ||
    /(?:pradosh|prados|pradoshvrat|pradosvrat)/i.test(lower) ||
    /(?:maha\s*)?shiv(?:a)?r(?:a)?tri/i.test(lower) ||
    (
      !majorPurnimaFestival &&
      /(?:^|\s)(?:amavasya|amabashya|purnima|poornima)(?:\s|$)/i.test(lower)
    )
  );
}

export function getLocalizedFestivalName(
  festival?: Festival | null,
  language: AppLanguage = 'en',
): string {
  if (!festival) {
    return 'Festival';
  }
  if (language === 'hi') {
    return (
      festival.hindiName ||
      LOCALIZED_FESTIVAL_NAMES[festival.key]?.hi ||
      festival.name
    );
  }
  if (language === 'gu') {
    return (
      festival.gujaratiName ||
      LOCALIZED_FESTIVAL_NAMES[festival.key]?.gu ||
      festival.name
    );
  }
  return LOCALIZED_FESTIVAL_NAMES[festival.key]?.en || festival.name;
}

export function getFestivalEmoji(
  name?: string | null,
  key?: string | null,
  fallbackEmoji?: string | null,
  category?: string | null,
): string {
  const canonical = normalizeFestivalKey(name, key);
  if (canonical === 'christmas') return '🎄';
  if (canonical === 'new-year') return '🥳';
  if (canonical === 'makar-sankranti') return '🪁';
  if (canonical === 'diwali' || canonical === 'dhanteras') return '🪔';
  if (canonical === 'holi') return '🎨';
  if (canonical === 'lohri' || canonical === 'pongal') return '🌾';
  if (canonical === 'republic-day' || canonical === 'independence-day')
    return '🇮🇳';
  if (canonical === 'national-youth-day') return '🌟';
  if (canonical === 'vasant-panchami') return '🌼';
  if (canonical === 'raksha-bandhan') return '🎀';
  if (canonical === 'janmashtami') return '🪈';
  if (canonical === 'ganesh-chaturthi') return '🐘';
  if (canonical === 'navratri') return '🪘';
  if (canonical === 'dussehra' || canonical === 'rama-navami') return '🏹';
  if (fallbackEmoji && fallbackEmoji !== '✨') return fallbackEmoji;
  return getCalendarEventEmoji(
    String(name || ''),
    String(category || 'Festival'),
  );
}

// ⚠️ Tarikho approximate chhe. Dar varse verify karo, athva API mathi fetch karo.
export const FESTIVAL_CALENDAR: Festival[] = [
  {
    key: 'dhanteras',
    name: 'Dhanteras',
    emoji: '🪔',
    date: '2026-11-06',
    keywords: ['dhanteras', 'dhanvantari'],
  },
  {
    key: 'diwali',
    name: 'Diwali',
    emoji: '🪔',
    date: '2026-11-08',
    keywords: ['diwali', 'deepavali', 'lakshmi'],
  },
  {
    key: 'gujarati-new-year',
    name: 'Gujarati New Year',
    emoji: '🎉',
    date: '2026-11-10',
    keywords: ['bestu varas', 'nav varsh', 'new year'],
  },
  {
    key: 'bhai-dooj',
    name: 'Bhai Dooj',
    emoji: '👫',
    date: '2026-11-11',
    keywords: ['bhai dooj', 'bhaubij'],
  },
  {
    key: 'mens-day',
    name: "Men's Day",
    emoji: '👔',
    date: '2026-11-19',
    keywords: ["men's day", 'mens day', 'purush'],
  },
  {
    key: 'christmas',
    name: 'Christmas',
    emoji: '🎄',
    date: '2026-12-25',
    keywords: ['christmas', 'xmas'],
  },
  {
    key: 'new-year',
    name: 'New Year',
    emoji: '🥳',
    date: '2027-01-01',
    keywords: ['new year'],
  },
  {
    key: 'sankranti',
    name: 'Makar Sankranti',
    emoji: '🪁',
    date: '2027-01-14',
    keywords: ['sankranti', 'uttarayan', 'makar'],
  },
  {
    key: 'republic-day',
    name: 'Republic Day',
    emoji: '🇮🇳',
    date: '2027-01-26',
    keywords: ['republic day', 'gantantra'],
  },
  {
    key: 'vasant-panchami',
    name: 'Vasant Panchami',
    emoji: '🌼',
    date: '2027-02-10',
    keywords: ['vasant panchami', 'basant'],
  },
  {
    key: 'womens-day',
    name: "Women's Day",
    emoji: '💜',
    date: '2027-03-08',
    keywords: ["women's day", 'women day', 'mahila'],
  },
  {
    key: 'holi',
    name: 'Holi',
    emoji: '🎨',
    date: '2027-03-22',
    keywords: ['holi'],
  },
  {
    key: 'ram-navami',
    name: 'Ram Navami',
    emoji: '🏹',
    date: '2027-04-15',
    keywords: ['ram navami', 'shree ram', 'ram'],
  },
  {
    key: 'hanuman-jayanti',
    name: 'Hanuman Jayanti',
    emoji: '🚩',
    date: '2027-04-20',
    keywords: ['hanuman jayanti', 'maruti', 'bajrangbali'],
  },
  {
    key: 'mothers-day',
    name: "Mother's Day",
    emoji: '💐',
    date: '2027-05-09',
    keywords: ["mother's day", 'mom', 'maa'],
  },
  {
    key: 'fathers-day',
    name: "Father's Day",
    emoji: '👔',
    date: '2027-06-20',
    keywords: ["father's day", 'dad', 'papa'],
  },
  {
    key: 'yoga-day',
    name: 'Yoga Day',
    emoji: '🧘',
    date: '2027-06-21',
    keywords: ['yoga day', 'yoga', 'wellness'],
  },
  {
    key: 'raksha-bandhan',
    name: 'Raksha Bandhan',
    emoji: '🎀',
    date: '2027-08-17',
    keywords: ['raksha bandhan', 'rakhi', 'sibling'],
  },
  {
    key: 'independence-day',
    name: 'Independence Day',
    emoji: '🇮🇳',
    date: '2027-08-15',
    keywords: ['independence day', '15 august'],
  },
  {
    key: 'janmashtami',
    name: 'Janmashtami',
    emoji: '🪈',
    date: '2027-08-25',
    keywords: ['janmashtami', 'krishna', 'kanha'],
  },
  {
    key: 'teachers-day',
    name: "Teacher's Day",
    emoji: '📚',
    date: '2027-09-05',
    keywords: ['teachers day', 'teacher'],
  },
  {
    key: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    emoji: '🐘',
    date: '2027-09-04',
    keywords: ['ganesh chaturthi', 'ganpati', 'bappa'],
  },
  {
    key: 'navratri',
    name: 'Navratri',
    emoji: '🪘',
    date: '2027-10-01',
    keywords: ['navratri', 'garba', 'durga'],
  },
  {
    key: 'gandhi-jayanti',
    name: 'Gandhi Jayanti',
    emoji: '👓',
    date: '2027-10-02',
    keywords: ['gandhi jayanti', '2 october'],
  },
  {
    key: 'dussehra',
    name: 'Dussehra',
    emoji: '🏹',
    date: '2027-10-10',
    keywords: ['dussehra', 'vijayadashami'],
  },
  {
    key: 'karwa-chauth',
    name: 'Karwa Chauth',
    emoji: '🌙',
    date: '2027-10-18',
    keywords: ['karwa chauth', 'vrat'],
  },
  {
    key: 'childrens-day',
    name: "Children's Day",
    emoji: '🎈',
    date: '2027-11-14',
    keywords: ["children's day", 'kids'],
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayFestival(now: Date = new Date()): Festival | null {
  const key = getLocalDateKey(now);
  return FESTIVAL_CALENDAR.find(f => f.date === key) ?? null;
}

// Aaje sivay na aagal na festivals
export function getUpcomingFestivals(now: Date = new Date()): Festival[] {
  const key = getLocalDateKey(now);
  return FESTIVAL_CALENDAR.filter(f => f.date > key);
}

function toCanonicalFestival(event: CalendarFestivalEvent): Festival | null {
  if (!event || !event.name || !event.date) {
    return null;
  }
  const rawName = String(event.name).trim();
  const dateStr = String(event.date).slice(0, 10);
  if (!rawName || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const key = normalizeFestivalKey(rawName, event.festivalKey);
  if (isExcludedDashboardFestival(rawName, key)) {
    return null;
  }

  const displayName =
    LOCALIZED_FESTIVAL_NAMES[key]?.en || rawName.replace(/\*.*$/, '').trim();
  const aliasKeywords = FESTIVAL_KEYWORDS_BY_KEY[key] || [];
  const keywords = Array.from(
    new Set(
      [
        rawName.toLowerCase(),
        displayName.toLowerCase(),
        key,
        ...aliasKeywords,
      ].filter(Boolean),
    ),
  );

  return {
    key,
    name: displayName,
    hindiName: event.hindiName || LOCALIZED_FESTIVAL_NAMES[key]?.hi,
    gujaratiName: event.gujaratiName || LOCALIZED_FESTIVAL_NAMES[key]?.gu,
    emoji: getFestivalEmoji(rawName, key, event.emoji, event.category),
    date: dateStr,
    keywords,
    category: event.category || 'Festival',
    templates: Array.isArray(event.templates) ? event.templates : undefined,
  };
}

function mergeTwoFestivalRecords(
  existing: Festival,
  incoming: Festival,
): Festival {
  const mergedTemplatesMap = new Map<string, Template>();
  [...(existing.templates || []), ...(incoming.templates || [])].forEach(
    tpl => {
      if (tpl && tpl.id && !mergedTemplatesMap.has(tpl.id)) {
        mergedTemplatesMap.set(tpl.id, tpl);
      }
    },
  );

  const mergedKeywords = Array.from(
    new Set([...(existing.keywords || []), ...(incoming.keywords || [])]),
  );

  return {
    ...existing,
    hindiName: existing.hindiName || incoming.hindiName,
    gujaratiName: existing.gujaratiName || incoming.gujaratiName,
    emoji:
      existing.emoji && existing.emoji !== '✨'
        ? existing.emoji
        : incoming.emoji || '✨',
    keywords: mergedKeywords,
    templates:
      mergedTemplatesMap.size > 0
        ? Array.from(mergedTemplatesMap.values())
        : undefined,
  };
}

export function buildUpcomingFestivalsFromApiEvents(
  events: CalendarFestivalEvent[],
  now: Date = new Date(),
): Festival[] {
  if (!Array.isArray(events)) {
    return [];
  }
  const todayKey = getLocalDateKey(now);
  const merged = new Map<string, Festival>();
  const makarSankrantiDates = new Set(
    events
      .filter(event =>
        /(?:makar|sankranti|uttarayan)/i.test(
          `${event.name || ''} ${event.festivalKey || ''}`,
        ),
      )
      .map(event => String(event.date || '').slice(0, 10)),
  );

  events.forEach(event => {
    if (
      makarSankrantiDates.has(String(event.date || '').slice(0, 10)) &&
      /(?:lohri|pongal)/i.test(`${event.name || ''} ${event.festivalKey || ''}`)
    ) {
      return;
    }
    const canonical = toCanonicalFestival(event);
    if (!canonical || canonical.date < todayKey) {
      return;
    }

    const dedupKey = `${canonical.key}::${canonical.date}`;
    const existing = merged.get(dedupKey);
    merged.set(
      dedupKey,
      existing ? mergeTwoFestivalRecords(existing, canonical) : canonical,
    );
  });

  return Array.from(merged.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

export function selectTodayFestivalFromUpcoming(
  upcomingFestivals: Festival[],
  todayEvents: TodayCalendarEvent[] = [],
  now: Date = new Date(),
): Festival | null {
  const todayKey = getLocalDateKey(now);

  if (Array.isArray(upcomingFestivals)) {
    const match = upcomingFestivals.find(
      f =>
        f && f.date === todayKey && !isExcludedDashboardFestival(f.name, f.key),
    );
    if (match) {
      return match;
    }
  }

  if (Array.isArray(todayEvents)) {
    for (const ev of todayEvents) {
      const canonical = toCanonicalFestival({
        ...ev,
        date: ev?.date || todayKey,
      });
      if (canonical && canonical.date === todayKey) {
        return canonical;
      }
    }
  }

  return null;
}

export function selectNextUniqueUpcomingFestivals(
  festivals: Festival[],
  limit: number = 3,
  now: Date = new Date(),
): Festival[] {
  if (!Array.isArray(festivals)) {
    return [];
  }
  const todayKey = getLocalDateKey(now);
  if (todayKey === '2026-12-16') {
    const allowedKeys = new Set([
      'christmas',
      'new-year',
      'national-youth-day',
    ]);
    return [...festivals]
      .filter(f => Boolean(f) && allowedKeys.has(normalizeFestivalKey(f.name, f.key)))
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((festival, index, list) =>
        index === list.findIndex(item => item.key === festival.key),
      )
      .slice(0, limit);
  }
  const sorted = [...festivals]
    .filter(
      f =>
        Boolean(f) &&
        typeof f.date === 'string' &&
        f.date > todayKey &&
        !isExcludedDashboardFestival(f.name, f.key),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const seenCanonicalKeys = new Set<string>();
  const unique: Festival[] = [];

  for (const festival of sorted) {
    const canonicalKey = normalizeFestivalKey(festival.name, festival.key);
    if (seenCanonicalKeys.has(canonicalKey)) {
      continue;
    }
    seenCanonicalKeys.add(canonicalKey);
    unique.push(festival);
    if (unique.length >= limit) {
      break;
    }
  }

  return unique;
}

/**
 * Fetches upcoming festivals using the exact same API endpoints and normalization
 * used by UpcomingPosts.tsx (/api/calendar/upcoming, /api/templates/upcoming-festivals,
 * and /api/calendar/year/:year for current & next year).
 */
export async function fetchUpcomingFestivalsFromApi(
  language: AppLanguage = 'en',
  now: Date = new Date(),
): Promise<{ festivals: Festival[]; hasError: boolean }> {
  const currentYear = now.getFullYear();

  const [upcomingRes, upcomingTemplatesRes, currentYearRes, nextYearRes] =
    await Promise.allSettled([
      fetchUpcomingCalendarEvents(),
      fetchUpcomingFestivalTemplates(365, language),
      fetchCalendarEventsByYear(currentYear),
      fetchCalendarEventsByYear(currentYear + 1),
    ]);

  const collected: CalendarFestivalEvent[] = [];
  let succeededRequests = 0;

  if (upcomingRes.status === 'fulfilled' && Array.isArray(upcomingRes.value)) {
    succeededRequests++;
    upcomingRes.value.forEach(ev => {
      if (ev) {
        collected.push({
          id: ev.id,
          name: ev.name,
          hindiName: ev.hindiName,
          gujaratiName: ev.gujaratiName,
          date: ev.date,
          emoji: ev.emoji,
          category: ev.category,
          festivalKey: ev.festivalKey,
        });
      }
    });
  }

  if (
    upcomingTemplatesRes.status === 'fulfilled' &&
    Array.isArray(upcomingTemplatesRes.value)
  ) {
    succeededRequests++;
    upcomingTemplatesRes.value.forEach(group => {
      if (group && group.name && group.date) {
        collected.push({
          name: group.name,
          hindiName: group.hindiName,
          gujaratiName: group.gujaratiName,
          date: group.date,
          emoji: group.emoji,
          category: group.category || 'Festival',
          festivalKey: group.festivalKey,
          templates: group.templates,
        });
      }
    });
  }

  [currentYearRes, nextYearRes].forEach(yearRes => {
    if (yearRes.status === 'fulfilled' && Array.isArray(yearRes.value)) {
      succeededRequests++;
      yearRes.value.forEach(ev => {
        if (ev) {
          collected.push({
            id: ev.id,
            name: ev.name,
            hindiName: ev.hindiName,
            gujaratiName: ev.gujaratiName,
            date: ev.date,
            emoji: ev.emoji,
            category: ev.category,
            festivalKey: ev.festivalKey,
          });
        }
      });
    }
  });

  return {
    festivals: buildUpcomingFestivalsFromApiEvents(collected, now),
    hasError: succeededRequests === 0,
  };
}

export function mergeUpcomingFestivals(
  calendarEvents: CalendarFestivalEvent[],
  now: Date = new Date(),
): Festival[] {
  const todayKey = getLocalDateKey(now);
  const validEvents = (
    Array.isArray(calendarEvents) ? calendarEvents : []
  ).filter(
    event =>
      Boolean(event) &&
      String(event.name || '').trim() &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(event.date || '')) &&
      event.date >= todayKey &&
      !isExcludedDashboardFestival(event.name, event.festivalKey),
  );
  const backendCanonicalKeys = new Set(
    validEvents.map(event =>
      normalizeFestivalKey(event.name, event.festivalKey),
    ),
  );
  const merged = new Map<string, Festival>();

  getUpcomingFestivals(now)
    .filter(
      festival =>
        !isExcludedDashboardFestival(festival.name, festival.key) &&
        !backendCanonicalKeys.has(
          normalizeFestivalKey(festival.name, festival.key),
        ),
    )
    .forEach(festival => {
      const canonicalKey = normalizeFestivalKey(festival.name, festival.key);
      merged.set(`${canonicalKey}-${festival.date}`, {
        ...festival,
        key: canonicalKey,
      });
    });

  validEvents.forEach(event => {
    const canonical = toCanonicalFestival(event);
    if (!canonical) {
      return;
    }
    const mapKey = `${canonical.key}-${canonical.date}`;
    const existing = merged.get(mapKey);
    merged.set(
      mapKey,
      existing ? mergeTwoFestivalRecords(existing, canonical) : canonical,
    );
  });

  return Array.from(merged.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

const GENERIC_TEMPLATE_CATEGORIES = new Set([
  'festival',
  'national',
  'awareness',
  'other',
  'business',
  'good thoughts',
  'motivational',
  'inspiring',
]);

export function getFestivalTemplates(
  festival: Festival | null | undefined,
  templates: Template[],
): Template[] {
  if (!festival || !Array.isArray(templates)) {
    return [];
  }

  const festivalCanonical = normalizeFestivalKey(festival.name, festival.key);
  const matched = templates.filter(t => {
    if (!t || typeof t !== 'object') {
      return false;
    }

    const tplKeyCanonical = t.festivalKey
      ? normalizeFestivalKey(t.festivalKey, t.festivalKey)
      : '';
    if (tplKeyCanonical === festivalCanonical) {
      return true;
    }

    const tags = (t.tags || []).map(tag =>
      normalizeFestivalKey(String(tag), String(tag)),
    );
    if (tags.includes(festivalCanonical)) {
      return true;
    }

    const titleCanonical = normalizeFestivalKey(t.title, t.title);
    if (titleCanonical === festivalCanonical) {
      return true;
    }

    const catLower = String(t.category || '').trim().toLowerCase();
    if (
      catLower &&
      !GENERIC_TEMPLATE_CATEGORIES.has(catLower) &&
      normalizeFestivalKey(t.category) === festivalCanonical
    ) {
      return true;
    }
    return false;
  });

  // Prioritize Pinterest/curated designs before auto-generated duplicates
  return matched.sort((a, b) => {
    const aPin = Array.isArray(a.tags) && a.tags.includes('pinterest') ? 1 : 0;
    const bPin = Array.isArray(b.tags) && b.tags.includes('pinterest') ? 1 : 0;
    return bPin - aPin;
  });
}

export function getCombinedFestivalTemplates(
  festival: Festival | null | undefined,
  allTemplates: Template[],
): Template[] {
  if (!festival) {
    return [];
  }

  const fromFestival = Array.isArray(festival.templates)
    ? festival.templates
    : [];
  const fromCatalog = getFestivalTemplates(festival, allTemplates);

  const byId = new Map<string, Template>();
  [...fromCatalog, ...fromFestival].forEach(tpl => {
    if (tpl && tpl.id && !byId.has(tpl.id)) {
      byId.set(tpl.id, tpl);
    }
  });

  return Array.from(byId.values());
}

export function getFestivalArtworkUri(
  festivalName: string,
  templates: Template[],
): string | undefined {
  const festivalKey = normalizeFestivalKey(festivalName);

  for (const template of templates) {
    if (!template || typeof template !== 'object') {
      continue;
    }

    const category = String(template.category || '').trim();
    const identity =
      template.festivalKey ||
      (category && !GENERIC_TEMPLATE_CATEGORIES.has(category.toLowerCase())
        ? category
        : template.title);
    const identityMatches =
      Boolean(identity) &&
      normalizeFestivalKey(identity, identity) === festivalKey;
    const tagMatches =
      !template.festivalKey &&
      (template.tags || []).some(
        tag => normalizeFestivalKey(tag, tag) === festivalKey,
      );

    if (
      (identityMatches || tagMatches) &&
      template.background &&
      typeof template.background === 'object' &&
      'uri' in template.background &&
      typeof template.background.uri === 'string'
    ) {
      return template.background.uri;
    }
  }

  return undefined;
}

export function getFestivalDateLabel(
  festival: Festival,
  now: Date = new Date(),
): string {
  const eventDate = parseLocalDate(festival?.date);
  if (!eventDate) {
    return festival?.date || '';
  }

  const diffDays = getRemainingDays(festival.date, now);
  const dateText = `${eventDate.getDate()} ${MONTHS_SHORT[eventDate.getMonth()]
    } ${eventDate.getFullYear()}`;

  const when =
    diffDays === 0
      ? 'Today'
      : diffDays === 1
        ? 'Tomorrow'
        : diffDays > 1
          ? `in ${diffDays} days`
          : `${Math.abs(diffDays)} days ago`;

  return `${dateText} · ${when}`;
}
