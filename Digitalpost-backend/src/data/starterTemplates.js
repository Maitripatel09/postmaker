const TEMPLATES_PER_FESTIVAL = 8;

const FESTIVALS = [
  {
    key: 'dhanteras',
    category: 'Dhanteras',
    tags: ['dhanteras', 'dhanvantari'],
    names: {
      en: 'Dhanteras',
      hi: 'धनतेरस',
      gu: 'ધનતેરસ',
    },
    greetings: {
      en: 'Happy Dhanteras',
      hi: 'धनतेरस की शुभकामनाएँ',
      gu: 'ધનતેરસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Diwali',
      hi: 'शुभ दीपावली',
      gu: 'શુભ દિવાળી',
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
    greetings: {
      en: 'Kali Chaudas',
      hi: 'नरक चतुर्दशी की शुभकामनाएँ',
      gu: 'કાળી ચૌદશની શુભેચ્છાઓ',
    },
    colors: ['#FFD166', '#FFE7A3', '#F6BD60', '#FFF0C2'],
  },
  {
    key: 'gujarati-new-year',
    category: 'Gujarati New Year',
    tags: ['gujarati new year', 'bestu varas', 'nav varsh', 'new year'],
    names: {
      en: 'Gujarati New Year',
      hi: 'गुजराती नववर्ष',
      gu: 'ગુજરાતી નવું વર્ષ',
    },
    greetings: {
      en: 'Happy Gujarati New Year',
      hi: 'गुजराती नववर्ष की शुभकामनाएँ',
      gu: 'સાલ મુબારક',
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
    greetings: {
      en: 'Happy Bhai Dooj',
      hi: 'भाई दूज की शुभकामनाएँ',
      gu: 'ભાઈબીજની શુભેચ્છાઓ',
    },
    colors: ['#FFB4A2', '#FFE0B5', '#F4A261', '#FFD6A5'],
  },
  {
    key: 'christmas',
    category: 'Christmas',
    tags: ['christmas', 'xmas'],
    names: {
      en: 'Christmas',
      hi: 'क्रिसमस',
      gu: 'નાતાલ',
    },
    greetings: {
      en: 'Merry Christmas',
      hi: 'क्रिसमस की शुभकामनाएँ',
      gu: 'નાતાલની શુભેચ્છાઓ',
    },
    colors: ['#FFE7A3', '#EAF4D3', '#FFD166', '#FFF0C2'],
  },
  {
    key: 'new-year',
    category: 'New Year',
    tags: ['new year', 'new beginnings'],
    names: {
      en: 'New Year',
      hi: 'नववर्ष',
      gu: 'નવું વર્ષ',
    },
    greetings: {
      en: 'Happy New Year',
      hi: 'नववर्ष की शुभकामनाएँ',
      gu: 'નવા વર્ષની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Makar Sankranti',
      hi: 'मकर संक्रांति की शुभकामनाएँ',
      gu: 'ઉત્તરાયણની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Republic Day',
      hi: 'गणतंत्र दिवस की शुभकामनाएँ',
      gu: 'પ્રજાસત્તાક દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Vasant Panchami',
      hi: 'बसंत पंचमी की शुभकामनाएँ',
      gu: 'વસંત પંચમીની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Women’s Day',
      hi: 'महिला दिवस की शुभकामनाएँ',
      gu: 'મહિલા દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Holi',
      hi: 'होली की शुभकामनाएँ',
      gu: 'હોળીની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Raksha Bandhan',
      hi: 'रक्षाबंधन की शुभकामनाएँ',
      gu: 'રક્ષાબંધનની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Janmashtami',
      hi: 'जन्माष्टमी की शुभकामनाएँ',
      gu: 'જન્માષ્ટમીની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Ganesh Chaturthi',
      hi: 'गणेश चतुर्थी की शुभकामनाएँ',
      gu: 'ગણેશ ચતુર્થીની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Navratri',
      hi: 'नवरात्रि की शुभकामनाएँ',
      gu: 'નવરાત્રીની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Independence Day',
      hi: 'स्वतंत्रता दिवस की शुभकामनाएँ',
      gu: 'સ્વતંત્રતા દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Gandhi Jayanti',
      hi: 'गांधी जयंती की शुभकामनाएँ',
      gu: 'ગાંધી જયંતિની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Teachers Day',
      hi: 'शिक्षक दिवस की शुभकामनाएँ',
      gu: 'શિક્ષક દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Children’s Day',
      hi: 'बाल दिवस की शुभकामनाएँ',
      gu: 'બાળ દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Yoga Day',
      hi: 'योग दिवस की शुभकामनाएँ',
      gu: 'યોગ દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Mother’s Day',
      hi: 'मातृ दिवस की शुभकामनाएँ',
      gu: 'માતૃ દિવસની શુભેચ્છાઓ',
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
    greetings: {
      en: 'Happy Father’s Day',
      hi: 'पितृ दिवस की शुभकामनाएँ',
      gu: 'પિતૃ દિવસની શુભેચ્છાઓ',
    },
    colors: ['#BDE0FE', '#A2D2FF', '#D6F5D6', '#FFE7A3'],
  },
];

const FESTIVAL_IMAGE_NAMES = {
  'kali-chaudas': ['kali-chaudas-01'],
  dhanteras: [
    'dhanteras-gold-01', 'dhanteras-diya-02',
    'dhanteras-kalash-03', 'dhanteras-lakshmi-04',
    'dhanteras-coins-05', 'dhanteras-puja-06',
    'dhanteras-traditional-07', 'dhanteras-greeting-08',
  ],
  diwali: [
    'diwali-diya-01', 'diwali-rangoli-02',
    'diwali-lakshmi-03', 'diwali-fireworks-04',
    'diwali-lights-05', 'diwali-traditional-06',
    'diwali-golden-07', 'diwali-greeting-08',
  ],
  'gujarati-new-year': [
    'bestu-varas-01', 'bestu-varas-kalash-02',
    'bestu-varas-rangoli-03', 'bestu-varas-diya-04',
    'bestu-varas-traditional-05', 'bestu-varas-greeting-06',
    'bestu-varas-golden-07', 'bestu-varas-family-08',
  ],
  'bhai-dooj': [
    'bhai-dooj-tilak-01', 'bhai-dooj-sibling-02',
    'bhai-dooj-rakhi-03', 'bhai-dooj-diya-04',
    'bhai-dooj-traditional-05', 'bhai-dooj-puja-06',
    'bhai-dooj-golden-07', 'bhai-dooj-greeting-08',
  ],
  'new-year': [
    'new-year-fireworks-01', 'new-year-golden-02',
    'new-year-celebration-03', 'new-year-clock-04',
    'new-year-confetti-05', 'new-year-elegant-06',
    'new-year-party-07', 'new-year-greeting-08',
  ],
  sankranti: [
    'sankranti-kite-01', 'sankranti-uttarayan-02',
    'sankranti-sun-03', 'sankranti-kites-04',
    'sankranti-festival-05', 'sankranti-traditional-06',
    'sankranti-colorful-07', 'sankranti-greeting-08',
  ],
  'republic-day': [
    'republic-day-flag-01', 'republic-day-india-02',
    'republic-day-tricolor-03', 'republic-day-ashoka-04',
    'republic-day-parade-05', 'republic-day-patriotic-06',
    'republic-day-soldier-07', 'republic-day-greeting-08',
  ],
  'vasant-panchami': [
    'vasant-panchami-saraswati-01', 'vasant-panchami-yellow-02',
    'vasant-panchami-flowers-03', 'vasant-panchami-veena-04',
    'vasant-panchami-puja-05', 'vasant-panchami-spring-06',
    'vasant-panchami-traditional-07', 'vasant-panchami-greeting-08',
  ],
  'womens-day': [
    'womens-day-women-01', 'womens-day-purple-02',
    'womens-day-flowers-03', 'womens-day-empowerment-04',
    'womens-day-equality-05', 'womens-day-elegant-06',
    'womens-day-celebration-07', 'womens-day-greeting-08',
  ],
  holi: [
    'holi-colors-01', 'holi-gulal-02',
    'holi-pichkari-03', 'holi-radha-krishna-04',
    'holi-colorful-05', 'holi-festival-06',
    'holi-traditional-07', 'holi-greeting-08',
  ],
  'raksha-bandhan': [
    'raksha-bandhan-rakhi-01', 'raksha-bandhan-sibling-02',
    'raksha-bandhan-tilak-03', 'raksha-bandhan-gift-04',
    'raksha-bandhan-traditional-05', 'raksha-bandhan-love-06',
    'raksha-bandhan-family-07', 'raksha-bandhan-greeting-08',
  ],
  janmashtami: [
    'janmashtami-krishna-01', 'janmashtami-matki-02',
    'janmashtami-flute-03', 'janmashtami-peacock-04',
    'janmashtami-radha-krishna-05', 'janmashtami-temple-06',
    'janmashtami-makhan-07', 'janmashtami-greeting-08',
  ],
  'ganesh-chaturthi': [
    'ganesh-chaturthi-ganpati-01', 'ganesh-chaturthi-modak-02',
    'ganesh-chaturthi-puja-03', 'ganesh-chaturthi-flower-04',
    'ganesh-chaturthi-traditional-05', 'ganesh-chaturthi-mandap-06',
    'ganesh-chaturthi-golden-07', 'ganesh-chaturthi-greeting-08',
  ],
  navratri: [
    'navratri-garba-01', 'navratri-durga-02',
    'navratri-dandiya-03', 'navratri-maa-04',
    'navratri-colorful-05', 'navratri-traditional-06',
    'navratri-celebration-07', 'navratri-greeting-08',
  ],
  'independence-day': [
    'independence-day-flag-01', 'independence-day-tricolor-02',
    'independence-day-india-03', 'independence-day-freedom-04',
    'independence-day-soldier-05', 'independence-day-patriotic-06',
    'independence-day-ashoka-07', 'independence-day-greeting-08',
  ],
  'gandhi-jayanti': [
    'gandhi-jayanti-gandhi-01', 'gandhi-jayanti-peace-02',
    'gandhi-jayanti-charkha-03', 'gandhi-jayanti-tricolor-04',
    'gandhi-jayanti-quote-05', 'gandhi-jayanti-india-06',
    'gandhi-jayanti-traditional-07', 'gandhi-jayanti-greeting-08',
  ],
  'teachers-day': [
    'teachers-day-teacher-01', 'teachers-day-books-02',
    'teachers-day-classroom-03', 'teachers-day-flowers-04',
    'teachers-day-education-05', 'teachers-day-thanks-06',
    'teachers-day-school-07', 'teachers-day-greeting-08',
  ],
  'childrens-day': [
    'childrens-day-kids-01', 'childrens-day-balloons-02',
    'childrens-day-cartoon-03', 'childrens-day-school-04',
    'childrens-day-colorful-05', 'childrens-day-play-06',
    'childrens-day-fun-07', 'childrens-day-greeting-08',
  ],
  'yoga-day': [
    'yoga-day-meditation-01', 'yoga-day-nature-02',
    'yoga-day-sunrise-03', 'yoga-day-yoga-04',
    'yoga-day-peace-05', 'yoga-day-fitness-06',
    'yoga-day-wellness-07', 'yoga-day-greeting-08',
  ],
  'mothers-day': [
    'mothers-day-mother-01', 'mothers-day-flowers-02',
    'mothers-day-love-03', 'mothers-day-family-04',
    'mothers-day-pink-05', 'mothers-day-heart-06',
    'mothers-day-elegant-07', 'mothers-day-greeting-08',
  ],
  'fathers-day': [
    'fathers-day-father-01', 'fathers-day-family-02',
    'fathers-day-love-03', 'fathers-day-dad-04',
    'fathers-day-blue-05', 'fathers-day-children-06',
    'fathers-day-elegant-07', 'fathers-day-greeting-08',
  ],
};

const PINTEREST_CHRISTMAS_TEMPLATES = [
  {
    catalogKey: 'festival-upcoming-christmas-pinterest-01',
    title: 'Santa Hat Christmas Greeting',
    backgroundUrl:
      'https://i.pinimg.com/736x/84/ae/69/84ae69d0ea81b766d6d8d1cdc49f38b9.jpg',
    text: '',
    tags: ['christmas', 'xmas', 'santa', 'pinterest'],
    translations: {
      en: { title: 'Santa Hat Christmas Greeting', defaultText: '' },
      hi: { title: 'सांता हैट क्रिसमस शुभकामना', defaultText: '' },
      gu: { title: 'સાન્ટા હેટ ક્રિસમસ શુભેચ્છા', defaultText: '' },
    },
  },
  {
    catalogKey: 'festival-upcoming-christmas-pinterest-02',
    title: 'Evergreen Christmas Wishes',
    backgroundUrl:
      'https://i.pinimg.com/1200x/f6/74/3f/f6743f682d7a91a9482b8dd4feb42875.jpg',
    text: '',
    tags: ['christmas', 'xmas', 'evergreen', 'pinterest'],
    translations: {
      en: { title: 'Evergreen Christmas Wishes', defaultText: '' },
      hi: { title: 'सदाबहार क्रिसमस शुभकामनाएँ', defaultText: '' },
      gu: { title: 'એવરગ્રીન ક્રિસમસ શુભેચ્છાઓ', defaultText: '' },
    },
  },
  {
    catalogKey: 'festival-upcoming-christmas-pinterest-03',
    title: 'Golden Christmas Greeting',
    backgroundUrl:
      'https://i.pinimg.com/736x/72/b3/ec/72b3ec426407b615408a3ab96ec1dd34.jpg',
    text: '',
    tags: ['christmas', 'xmas', 'gold', 'pinterest'],
    translations: {
      en: { title: 'Golden Christmas Greeting', defaultText: '' },
      hi: { title: 'सुनहरी क्रिसमस शुभकामना', defaultText: '' },
      gu: { title: 'ગોલ્ડન ક્રિસમસ શુભેચ્છા', defaultText: '' },
    },
  },
  {
    catalogKey: 'festival-upcoming-christmas-pinterest-04',
    title: 'Animated Christmas Tree',
    backgroundUrl:
      'https://i.pinimg.com/originals/67/4a/5b/674a5b6732e02413cc2c2f742f5a197e.gif',
    text: 'Merry Christmas',
    tags: ['christmas', 'xmas', 'animated', 'pinterest'],
    translations: {
      en: { title: 'Animated Christmas Tree', defaultText: 'Merry Christmas' },
      hi: { title: 'एनिमेटेड क्रिसमस ट्री', defaultText: 'क्रिसमस की शुभकामनाएँ' },
      gu: { title: 'એનિમેટેડ ક્રિસમસ ટ્રી', defaultText: 'નાતાલની શુભેચ્છાઓ' },
    },
  },
];

const GENERATED_STARTER_TEMPLATES = FESTIVALS.flatMap((festival, festivalIndex) => {
  const imageNames = FESTIVAL_IMAGE_NAMES[festival.key] || [];
  const count =
    festival.key === 'christmas'
      ? TEMPLATES_PER_FESTIVAL - PINTEREST_CHRISTMAS_TEMPLATES.length
      : TEMPLATES_PER_FESTIVAL;

  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(2, '0');
    const catalogKey = `festival-upcoming-${festival.key}-${number}`;
    const assetName =
      festival.key === 'christmas' ? catalogKey : imageNames[index];
    const backgroundUrl = `/assets/templates/${assetName}.jpg`;
    const textColor = festival.colors[index % festival.colors.length];

    return {
      catalogKey,
      title: `${festival.names.en} Poster ${number}`,
      category: festival.category,
      tags: [
        ...festival.tags,
        'festival',
        `design ${number}`,
        ...(imageNames[index] ? [imageNames[index]] : []),
      ],
      backgroundUrl,
      defaultText: festival.greetings.en,
      recommendedTextColor: textColor,
      defaultFontSize: 30,
      language: 'all',
      mediaType: 'image',
      sortOrder: festivalIndex * TEMPLATES_PER_FESTIVAL + index,
      translations: {
        en: {
          title: `${festival.names.en} Poster ${number}`,
          defaultText: festival.greetings.en,
          backgroundUrl,
          recommendedTextColor: textColor,
        },
        hi: {
          title: `${festival.names.hi} पोस्टर ${number}`,
          defaultText: festival.greetings.hi,
          backgroundUrl,
          recommendedTextColor: textColor,
        },
        gu: {
          title: `${festival.names.gu} પોસ્ટર ${number}`,
          defaultText: festival.greetings.gu,
          backgroundUrl,
          recommendedTextColor: textColor,
        },
      },
    };
  });
}).concat(
  PINTEREST_CHRISTMAS_TEMPLATES.map((template, index) => ({
    ...template,
    category: 'Christmas',
    defaultText: template.text,
    recommendedTextColor: '#FFF0C2',
    defaultFontSize: 30,
    language: 'all',
    mediaType: 'image',
    sortOrder: 4 + index,
    translations: Object.fromEntries(
      Object.entries(template.translations).map(([language, translation]) => [
        language,
        {
          ...translation,
          backgroundUrl: template.backgroundUrl,
          recommendedTextColor: '#FFF0C2',
        },
      ]),
    ),
  })),
);

const AVAILABLE_ARTWORK_URLS = {
  'festival-upcoming-dhanteras-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865934/493ee9e7c288d0893ecaba4f18d0a131.jpg',
  'festival-upcoming-dhanteras-02':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865933/540f8c19e2a98ccd3a5c1bd27e437aba.jpg',
  'festival-upcoming-dhanteras-03':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/b055cf6a-9f5e-4e24-bfdf-960e09395b7c.jpg',
  'festival-upcoming-dhanteras-04':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865951/dhanteras-coins.png',
  'festival-upcoming-diwali-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865936/14515.jpg',
  'festival-upcoming-diwali-02':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/19483801.jpg',
  'festival-upcoming-diwali-03':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865936/21091.jpg',
  'festival-upcoming-diwali-04':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/22298.jpg',
  'festival-upcoming-diwali-05':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865935/28594.jpg',
  'festival-upcoming-diwali-06':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865934/575d954e-5469-4fc5-b767-ada254189296.jpg',
  'festival-upcoming-diwali-07':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865935/64d6c73d8e579c6538be89287920cc6f.jpg',
  'festival-upcoming-diwali-08':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865938/diwali-rangoli.png',
  'festival-upcoming-kali-chaudas-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865940/WhatsApp_Image_2026-10-31_at_12.49.00_PM.jpg',
  'festival-upcoming-gujarati-new-year-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865939/saal-mubarak.png',
  'festival-upcoming-new-year-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865939/new-year-fireworks.png',
  'festival-upcoming-new-year-02':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865939/new-year-golden-02.jpg',
  'festival-upcoming-new-year-03':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865938/download.png',
  'festival-upcoming-new-year-04':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/abf81f9862045e3ecafd1948ec7791ec.jpg',
  'festival-upcoming-new-year-05':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865940/videoframe_1949.png',
  'festival-upcoming-new-year-06':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865933/6a3913695c4d101062518c1a4412b246.jpg',
  'festival-upcoming-sankranti-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/a62bf926db23918a0705990e4165df13.jpg',
  'festival-upcoming-sankranti-02':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865937/b5c07cd80c73ac5e598f51199b498c52.jpg',
  'festival-upcoming-holi-01':
    'https://res.cloudinary.com/aeonotef/image/upload/v1795865938/d2f199815ae0184614c1ecbea842f8da.jpg',
};

const STARTER_TEMPLATES = GENERATED_STARTER_TEMPLATES
  .filter(
    (template) =>
      AVAILABLE_ARTWORK_URLS[template.catalogKey] ||
      template.tags.includes('pinterest'),
  )
  .map((template) => {
    const backgroundUrl = AVAILABLE_ARTWORK_URLS[template.catalogKey];
    if (!backgroundUrl) {
      return template;
    }

    return {
      ...template,
      backgroundUrl,
      translations: Object.fromEntries(
        Object.entries(template.translations).map(([language, translation]) => [
          language,
          { ...translation, backgroundUrl },
        ]),
      ),
    };
  });

module.exports = STARTER_TEMPLATES;
