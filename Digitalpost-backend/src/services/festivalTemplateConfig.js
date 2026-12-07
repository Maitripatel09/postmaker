/**
 * festivalTemplateConfig.js
 * Visual identity and multilingual translations for all calendar festivals.
 * Uses Cloudinary backgrounds (bg1.jpg through bg19.jpg).
 */

const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/aeonotef/image/upload/v1795756627';

// Comprehensive catalog of curated festival configurations
const FESTIVAL_CONFIG_CATALOG = {
  diwali: {
    key: 'diwali',
    name: 'Diwali',
    category: 'Festival',
    bgNum: 1, // bg1.jpg
    textColor: '#FFD166',
    tags: ['diwali', 'deepavali', 'festival', 'lights', 'lakshmi'],
    greetings: {
      en: 'Happy Diwali',
      hi: 'शुभ दीपावली',
      gu: 'શુભ દિવાળી',
    },
  },
  holi: {
    key: 'holi',
    name: 'Holi',
    category: 'Festival',
    bgNum: 16, // bg16.jpg
    textColor: '#FFFFFF',
    tags: ['holi', 'festival', 'colors', 'dhuleti', 'spring'],
    greetings: {
      en: 'Happy Holi',
      hi: 'होली की शुभकामनाएँ',
      gu: 'હોળીની શુભેચ્છા',
    },
  },
  'republic-day': {
    key: 'republic-day',
    name: 'Republic Day',
    category: 'National',
    bgNum: 3, // bg3.jpg
    textColor: '#FFFFFF',
    tags: ['republic-day', 'national', 'india', 'patriotism', '26-january'],
    greetings: {
      en: 'Happy Republic Day',
      hi: 'गणतंत्र दिवस की शुभकामनाएँ',
      gu: 'પ્રજાસત્તાક દિનની શુભકામના',
    },
  },
  'independence-day': {
    key: 'independence-day',
    name: 'Independence Day',
    category: 'National',
    bgNum: 3,
    textColor: '#FFFFFF',
    tags: ['independence-day', 'national', 'freedom', '15-august', 'india'],
    greetings: {
      en: 'Happy Independence Day',
      hi: 'स्वतंत्रता दिवस की शुभकामनाएँ',
      gu: 'સ્વાતંત્ર્ય દિનની શુભકામના',
    },
  },
  christmas: {
    key: 'christmas',
    name: 'Merry Christmas',
    category: 'Festival',
    bgNum: 2, // bg2.jpg
    textColor: '#FFFFFF',
    tags: ['christmas', 'xmas', 'holiday', 'winter', 'december'],
    greetings: {
      en: 'Merry Christmas',
      hi: 'क्रिसमस की शुभकामनाएँ',
      gu: 'નાતાલની શુભેચ્છાઓ',
    },
  },
  eid: {
    key: 'eid',
    name: 'Eid',
    category: 'Festival',
    bgNum: 14, // bg14.jpg
    textColor: '#EDE9FE',
    tags: ['eid', 'mubarak', 'islamic', 'festival', 'celebration'],
    greetings: {
      en: 'Eid Mubarak',
      hi: 'ईद मुबारक',
      gu: 'ઈદ મુબારક',
    },
  },
  'eid-e-milad': {
    key: 'eid-e-milad',
    name: 'Eid-e-Milad',
    category: 'Festival',
    bgNum: 14,
    textColor: '#EDE9FE',
    tags: ['eid', 'milad', 'prophet', 'celebration'],
    greetings: {
      en: 'Eid-e-Milad Mubarak',
      hi: 'ईद-ए-मिलाद मुबारक',
      gu: 'ઈદ-એ-મિલાદ મુબારક',
    },
  },
  bakrid: {
    key: 'bakrid',
    name: 'Bakrid / Eid al-Adha',
    category: 'Festival',
    bgNum: 15,
    textColor: '#FFFFFF',
    tags: ['bakrid', 'eid', 'adha', 'sacrifice', 'festival'],
    greetings: {
      en: 'Bakrid Mubarak',
      hi: 'बकरीद मुबारक',
      gu: 'બકરીદ મુબારક',
    },
  },
  'makar-sankranti': {
    key: 'makar-sankranti',
    name: 'Makar Sankranti',
    category: 'Festival',
    bgNum: 19, // bg19.jpg
    textColor: '#FFFFFF',
    tags: ['makar-sankranti', 'uttarayan', 'kite', 'harvest', 'festival'],
    greetings: {
      en: 'Happy Makar Sankranti',
      hi: 'मकर संक्रांति की शुभकामनाएँ',
      gu: 'ઉત્તરાયણની હાર્દિક શુભકામના',
    },
  },
  pongal: {
    key: 'pongal',
    name: 'Pongal',
    category: 'Festival',
    bgNum: 19,
    textColor: '#FFD166',
    tags: ['pongal', 'harvest', 'tamil', 'sankranti'],
    greetings: {
      en: 'Happy Pongal',
      hi: 'पोंगल की शुभकामनाएँ',
      gu: 'પોંગલની હાર્દિક શુભેચ્છાઓ',
    },
  },
  lohri: {
    key: 'lohri',
    name: 'Lohri',
    category: 'Festival',
    bgNum: 1,
    textColor: '#FFD166',
    tags: ['lohri', 'bonfire', 'punjabi', 'harvest'],
    greetings: {
      en: 'Happy Lohri',
      hi: 'लोहड़ी की लख लख बधाईयाँ',
      gu: 'લોહરીની શુભેચ્છાઓ',
    },
  },
  dhanteras: {
    key: 'dhanteras',
    name: 'Dhanteras',
    category: 'Festival',
    bgNum: 7,
    textColor: '#FFD166',
    tags: ['dhanteras', 'wealth', 'gold', 'lakshmi', 'festival'],
    greetings: {
      en: 'Happy Dhanteras',
      hi: 'धनतेरस की हार्दिक शुभकामनाएँ',
      gu: 'ધનતેરસની હાર્દિક શુભકામનાઓ',
    },
  },
  'narak-chaturdashi': {
    key: 'narak-chaturdashi',
    name: 'Kali Chaudas / Narak Chaturdashi',
    category: 'Festival',
    bgNum: 8,
    textColor: '#FFE7A3',
    tags: ['kali-chaudas', 'narak-chaturdashi', 'diwali', 'festival'],
    greetings: {
      en: 'Happy Kali Chaudas',
      hi: 'नरक चतुर्दशी की शुभकामनाएँ',
      gu: 'કાળી ચૌદશની હાર્દિક શુભકામના',
    },
  },
  'bhai-dooj': {
    key: 'bhai-dooj',
    name: 'Bhai Dooj',
    category: 'Festival',
    bgNum: 16,
    textColor: '#FFFFFF',
    tags: ['bhai-dooj', 'siblings', 'bhaiya-dooj', 'family'],
    greetings: {
      en: 'Happy Bhai Dooj',
      hi: 'भाई दूज की शुभकामनाएँ',
      gu: 'ભાઈબીજની હાર્દિક શુભકામના',
    },
  },
  'govardhan-puja': {
    key: 'govardhan-puja',
    name: 'Govardhan Puja',
    category: 'Festival',
    bgNum: 13,
    textColor: '#FFD166',
    tags: ['govardhan', 'annakut', 'krishna', 'puja'],
    greetings: {
      en: 'Happy Govardhan Puja & Annakut',
      hi: 'गोवर्धन पूजा एवं अन्नकूट की शुभकामनाएँ',
      gu: 'ગોવર્ધન પૂજા અને અન્નકૂટ દર્શન',
    },
  },
  rakhi: {
    key: 'rakhi',
    name: 'Raksha Bandhan',
    category: 'Festival',
    bgNum: 16,
    textColor: '#FFFFFF',
    tags: ['raksha-bandhan', 'rakhi', 'brother-sister', 'love'],
    greetings: {
      en: 'Happy Raksha Bandhan',
      hi: 'रक्षाबंधन की हार्दिक शुभकामनाएँ',
      gu: 'રક્ષાબંધનની હાર્દિક શુભકામનાઓ',
    },
  },
  janmashtami: {
    key: 'janmashtami',
    name: 'Krishna Janmashtami',
    category: 'Festival',
    bgNum: 12,
    textColor: '#FFD166',
    tags: ['janmashtami', 'krishna', 'dahi-handi', 'kanha', 'festival'],
    greetings: {
      en: 'Happy Krishna Janmashtami',
      hi: 'श्री कृष्ण जन्माष्टमी की हार्दिक शुभकामनाएँ',
      gu: 'શ્રી કૃષ્ણ જન્માષ્ટમીની હાર્દિક શુભકામના',
    },
  },
  'ganesh-chaturthi': {
    key: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    category: 'Festival',
    bgNum: 4,
    textColor: '#FFD166',
    tags: ['ganesh-chaturthi', 'ganpati-bappa', 'vinayaka', 'modak'],
    greetings: {
      en: 'Happy Ganesh Chaturthi',
      hi: 'गणेश चतुर्थी की हार्दिक शुभकामनाएँ',
      gu: 'ગણેશ ચતુર્થીની હાર્દિક શુભકામનાઓ',
    },
  },
  navratri: {
    key: 'navratri',
    name: 'Navratri / Durga Ashtami',
    category: 'Festival',
    bgNum: 6,
    textColor: '#FFFFFF',
    tags: ['navratri', 'durga-ashtami', 'garba', 'dandiya', 'ambemaa'],
    greetings: {
      en: 'Happy Navratri & Durga Ashtami',
      hi: 'नवरात्रि एवं दुर्गा अष्टमी की शुभकामनाएँ',
      gu: 'નવરાત્રિ અને દુર્ગાષ્ટમીની શુભકામના',
    },
  },
  dussehra: {
    key: 'dussehra',
    name: 'Dussehra / Vijayadashami',
    category: 'Festival',
    bgNum: 11,
    textColor: '#FFFFFF',
    tags: ['dussehra', 'vijayadashami', 'victory', 'ram'],
    greetings: {
      en: 'Happy Dussehra & Vijayadashami',
      hi: 'विजयादशमी (दशहरा) की हार्दिक शुभकामनाएँ',
      gu: 'વિજયાદશમી (દશેરા) ની હાર્દિક શુભકામના',
    },
  },
  'rama-navami': {
    key: 'rama-navami',
    name: 'Rama Navami',
    category: 'Festival',
    bgNum: 7,
    textColor: '#FFD166',
    tags: ['ram-navami', 'shri-ram', 'ayodhya', 'divine'],
    greetings: {
      en: 'Happy Rama Navami',
      hi: 'रामनवमी की हार्दिक शुभकामनाएँ',
      gu: 'રામનવમીની હાર્દિક શુભકામના',
    },
  },
  'gudi-padwa': {
    key: 'gudi-padwa',
    name: 'Gudi Padwa',
    category: 'Festival',
    bgNum: 10,
    textColor: '#B45309',
    tags: ['gudi-padwa', 'new-year', 'maharashtra', 'chaitra'],
    greetings: {
      en: 'Happy Gudi Padwa',
      hi: 'गुड़ी पड़वा की हार्दिक शुभकामनाएँ',
      gu: 'ગુડી પડવાની હાર્દિક શુભકામના',
    },
  },
  'vasant-panchami': {
    key: 'vasant-panchami',
    name: 'Vasant Panchami',
    category: 'Festival',
    bgNum: 9,
    textColor: '#B45309',
    tags: ['vasant-panchami', 'saraswati', 'spring', 'knowledge'],
    greetings: {
      en: 'Happy Vasant Panchami',
      hi: 'बसंत पंचमी एवं सरस्वती पूजा की शुभकामनाएँ',
      gu: 'વસંત પંચમી અને સરસ્વતી પૂજાની શુભેચ્છા',
    },
  },
  'gandhi-jayanti': {
    key: 'gandhi-jayanti',
    name: 'Gandhi Jayanti',
    category: 'National',
    bgNum: 9,
    textColor: '#17163E',
    tags: ['gandhi-jayanti', 'bapu', 'non-violence', 'national', 'peace'],
    greetings: {
      en: 'Happy Gandhi Jayanti',
      hi: 'गांधी जयंती पर शत्-शत् नमन',
      gu: 'ગાંધી જયંતીની શુભકામનાઓ',
    },
  },
  'new-year': {
    key: 'new-year',
    name: 'New Year',
    category: 'Festival',
    bgNum: 19,
    textColor: '#FFFFFF',
    tags: ['new-year', 'celebration', 'fresh-start', 'welcome'],
    greetings: {
      en: 'Happy New Year',
      hi: 'नव वर्ष की हार्दिक शुभकामनाएँ',
      gu: 'નવા વર્ષની હાર્દિક શુભકામનાઓ',
    },
  },
  'guru-nanak-jayanti': {
    key: 'guru-nanak-jayanti',
    name: 'Guru Nanak Jayanti',
    category: 'Festival',
    bgNum: 11,
    textColor: '#FFFFFF',
    tags: ['guru-nanak', 'gurpurab', 'sikh', 'peace'],
    greetings: {
      en: 'Happy Guru Nanak Jayanti',
      hi: 'गुरु नानक जयंती की लख लख बधाई',
      gu: 'ગુરુ નાનક જયંતીની હાર્દિક શુભેચ્છા',
    },
  },
  'mahavir-jayanti': {
    key: 'mahavir-jayanti',
    name: 'Mahavir Swami Jayanti',
    category: 'Festival',
    bgNum: 10,
    textColor: '#B45309',
    tags: ['mahavir-jayanti', 'jain', 'ahimsa', 'peace'],
    greetings: {
      en: 'Happy Mahavir Swami Jayanti',
      hi: 'महावीर जयंती की हार्दिक शुभकामनाएँ',
      gu: 'ભગવાન મહાવીર જયંતીની શુભકામના',
    },
  },
  'buddha-purnima': {
    key: 'buddha-purnima',
    name: 'Buddha Purnima',
    category: 'Festival',
    bgNum: 9,
    textColor: '#17163E',
    tags: ['buddha-purnima', 'buddhism', 'peace', 'enlightenment'],
    greetings: {
      en: 'Happy Buddha Purnima',
      hi: 'बुद्ध पूर्णिमा की हार्दिक शुभकामनाएँ',
      gu: 'બુદ્ધ પૂર્ણિમાની હાર્દિક શુભેચ્છા',
    },
  },
};

/**
 * Normalizes event names to group variations (e.g., 'Rama Navami *Smarta' -> 'rama-navami').
 */
function normalizeFestivalKey(rawName) {
  if (!rawName) return 'festival';
  const clean = String(rawName)
    .toLowerCase()
    .replace(/\*.*$/, '') // Remove *Samvat, *Smarta, *ISKCON
    .replace(/samvat|iskcon|smarta/gi, '')
    .trim();

  if (clean.includes('diwali') || clean.includes('deepavali')) return 'diwali';
  if (clean.includes('holi') || clean.includes('dhuleti')) return 'holi';
  if (clean.includes('republic')) return 'republic-day';
  if (clean.includes('independence')) return 'independence-day';
  if (clean.includes('christmas')) return 'christmas';
  if (clean.includes('bakrid') || clean.includes('eid al-adha')) return 'bakrid';
  if (clean.includes('eid-e-milad')) return 'eid-e-milad';
  if (clean.includes('eid') || clean.includes('ramadan') || clean.includes('ramzan')) return 'eid';
  if (clean.includes('makar') || clean.includes('sankranti') || clean.includes('uttarayan')) return 'makar-sankranti';
  if (clean.includes('pongal')) return 'pongal';
  if (clean.includes('lohri')) return 'lohri';
  if (clean.includes('dhanteras')) return 'dhanteras';
  if (clean.includes('narak') || clean.includes('kali chaudas')) return 'narak-chaturdashi';
  if (clean.includes('bhai') || clean.includes('bhaiya dooj')) return 'bhai-dooj';
  if (clean.includes('govardhan') || clean.includes('annakut')) return 'govardhan-puja';
  if (clean.includes('rakhi') || clean.includes('raksha bandhan')) return 'rakhi';
  if (clean.includes('janmashtami') || clean.includes('krishna')) return 'janmashtami';
  if (clean.includes('ganesh') || clean.includes('vinayaka')) return 'ganesh-chaturthi';
  if (clean.includes('shivaratri') || clean.includes('shiva')) return 'maha-shivaratri';
  if (clean.includes('navratri') || clean.includes('durga')) return 'navratri';
  if (clean.includes('dussehra') || clean.includes('vijayadashami')) return 'dussehra';
  if (clean.includes('rama navami') || clean.includes('ram navami')) return 'rama-navami';
  if (clean.includes('gudi padwa')) return 'gudi-padwa';
  if (clean.includes('vasant') || clean.includes('basant')) return 'vasant-panchami';
  if (clean.includes('gandhi jayanti')) return 'gandhi-jayanti';
  if (clean.includes('new year')) return 'new-year';
  if (clean.includes('guru nanak')) return 'guru-nanak-jayanti';
  if (clean.includes('mahavir')) return 'mahavir-jayanti';
  if (clean.includes('buddha')) return 'buddha-purnima';

  // Slugify for anything else
  return clean
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Maps raw calendar event type to application template category.
 */
function mapCalendarTypeToCategory(type) {
  const t = String(type || '').toLowerCase();
  if (t.includes('relig') || t.includes('festival')) return 'Festival';
  if (t.includes('government') || t.includes('national')) return 'National';
  if (t.includes('good to know') || t.includes('international') || t.includes('world')) return 'Awareness';
  return 'Festival';
}

/**
 * Stable deterministic hash to assign consistent Cloudinary backgrounds (bg1..bg19).
 */
function getDeterministicBackgroundNumber(key, category) {
  if (category === 'National') return 3; // bg3 (Festive gold/national)
  if (category === 'Awareness') return 9; // bg9 (Subtle light/corporate)

  // Stable hash
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 19;
  }
  return (Math.abs(hash) % 19) + 1; // 1 to 19
}

/**
 * Retrieves the configuration for a festival, falling back intelligently if not in catalog.
 */
function getConfigForFestival(festivalName, rawType = 'Religional Festival') {
  const key = normalizeFestivalKey(festivalName);
  const category = mapCalendarTypeToCategory(rawType);

  if (FESTIVAL_CONFIG_CATALOG[key]) {
    const curated = FESTIVAL_CONFIG_CATALOG[key];
    return {
      ...curated,
      category,
      backgroundUrl: `${CLOUDINARY_BASE_URL}/bg${curated.bgNum}.jpg`,
      isCurated: true,
    };
  }

  // Fallback intelligent configuration
  const bgNum = getDeterministicBackgroundNumber(key, category);
  const cleanTitle = String(festivalName).replace(/\*.*$/, '').trim();

  return {
    key,
    name: cleanTitle,
    category,
    bgNum,
    backgroundUrl: `${CLOUDINARY_BASE_URL}/bg${bgNum}.jpg`,
    textColor: [8, 12, 14, 15].includes(bgNum) ? '#FFFFFF' : [9, 10].includes(bgNum) ? '#17163E' : '#FFFFFF',
    tags: [key, category.toLowerCase(), 'celebration'],
    greetings: {
      en: `Happy ${cleanTitle}`,
      hi: `${cleanTitle} की हार्दिक शुभकामनाएँ`,
      gu: `${cleanTitle} ની હાર્દિક શુભકામના`,
    },
    isCurated: false,
  };
}

function getFestivalBackground(festivalName, rawType) {
  return getConfigForFestival(festivalName, rawType).backgroundUrl;
}

function getFestivalGreeting(festivalName, language = 'en', rawType) {
  const config = getConfigForFestival(festivalName, rawType);
  return config.greetings[language] || config.greetings.en || `Happy ${festivalName}`;
}

function getFestivalTags(festivalName, rawType) {
  return getConfigForFestival(festivalName, rawType).tags;
}

module.exports = {
  CLOUDINARY_BASE_URL,
  FESTIVAL_CONFIG_CATALOG,
  normalizeFestivalKey,
  mapCalendarTypeToCategory,
  getConfigForFestival,
  getFestivalBackground,
  getFestivalGreeting,
  getFestivalTags,
};
