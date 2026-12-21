import type { AppLanguage } from '../Home/templates';

export const TRANSLATIONS: Partial<
  Record<AppLanguage, Record<string, string>>
> & { en: Record<string, string> } = {
  en: {
    // Navigation & Tabs
    home: 'Home',
    customPost: 'Custom Post',
    create: 'Create',
    profile: 'Profile',

    // Common
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    ok: 'OK',
    loading: 'Loading...',
    retry: 'Retry',
    search: 'Search',
    viewAll: 'View All',
    upcoming: 'Upcoming',
    done: 'Done',
    error: 'Error',
    success: 'Success',

    // Dashboard & Templates
    searchTemplates: 'Search templates...',
    todaysPost: "Today's Post",
    upcomingFestivals: 'Upcoming Festivals',
    noTemplatesAvailable: 'No templates available in this category.',
    showingTemplates: 'Showing {{shown}} of {{total}} templates',

    // Profile & Language
    language: 'Language',
    english: 'English',
    gujarati: 'Gujarati',
    hindi: 'Hindi',
    selectLanguage: 'Select Language',
    businessDetails: 'Business Details',
    frames: 'Frames',
    logout: 'Logout',
    notifications: 'Notifications',
    subscription: 'Subscription',
    downloads: 'Downloads',

    // Auth
    signIn: 'Sign In',
    signUp: 'Sign Up',
    forgotPassword: 'Forgot Password',
    verifyOtp: 'Verify OTP',
    email: 'Email',
    password: 'Password',
    sendOtp: 'Send OTP',
  },
  gu: {
    // Navigation & Tabs
    home: 'હોમ',
    customPost: 'કસ્ટમ પોસ્ટ',
    create: 'બનાવો',
    profile: 'પ્રોફાઇલ',

    // Common
    cancel: 'રદ કરો',
    save: 'સાચવો',
    delete: 'કાઢી નાખો',
    ok: 'બરાબર',
    loading: 'લોડ થઈ રહ્યું છે...',
    retry: 'ફરી પ્રયાસ કરો',
    search: 'શોધો',
    viewAll: 'બધા જુઓ',
    upcoming: 'આગામી',
    done: 'પૂર્ણ',
    error: 'ભૂલ',
    success: 'સફળતા',

    // Dashboard & Templates
    searchTemplates: 'ટેમ્પલેટ્સ શોધો...',
    todaysPost: 'આજની પોસ્ટ',
    upcomingFestivals: 'આગામી તહેવારો',
    noTemplatesAvailable: 'આ કેટેગરીમાં કોઈ ટેમ્પલેટ ઉપલબ્ધ નથી.',
    showingTemplates: '{{total}} માંથી {{shown}} ટેમ્પલેટ્સ બતાવી રહ્યા છીએ',

    // Profile & Language
    language: 'ભાષા',
    english: 'અંગ્રેજી',
    gujarati: 'ગુજરાતી',
    hindi: 'હિન્દી',
    selectLanguage: 'ભાષા પસંદ કરો',
    businessDetails: 'વ્યવસાયની વિગતો',
    frames: 'ફ્રેમ્સ',
    logout: 'લૉગ આઉટ',
    notifications: 'સૂચનાઓ',
    subscription: 'સબ્સ્ક્રિપ્શન',
    downloads: 'ડાઉનલોડ્સ',

    // Auth
    signIn: 'સાઇન ઇન',
    signUp: 'સાઇન અપ',
    forgotPassword: 'પાસવર્ડ ભૂલી ગયા',
    verifyOtp: 'OTP ચકાસો',
    email: 'ઇમેઇલ',
    password: 'પાસવર્ડ',
    sendOtp: 'OTP મોકલો',
  },
  hi: {
    // Navigation & Tabs
    home: 'होम',
    customPost: 'कस्टम पोस्ट',
    create: 'बनाएं',
    profile: 'प्रोफ़ाइल',

    // Common
    cancel: 'रद्द करें',
    save: 'सहेजें',
    delete: 'हटाएं',
    ok: 'ठीक है',
    loading: 'लोड हो रहा है...',
    retry: 'पुनः प्रयास करें',
    search: 'खोजें',
    viewAll: 'सभी देखें',
    upcoming: 'आगामी',
    done: 'पूर्ण',
    error: 'त्रुटि',
    success: 'सफलता',

    // Dashboard & Templates
    searchTemplates: 'टेम्पलेट्स खोजें...',
    todaysPost: 'आज की पोस्ट',
    upcomingFestivals: 'आगामी त्योहार',
    noTemplatesAvailable: 'इस श्रेणी में कोई टेम्पलेट उपलब्ध नहीं है।',
    showingTemplates: '{{total}} में से {{shown}} टेम्पलेट्स दिखाए जा रहे हैं',

    // Profile & Language
    language: 'भाषा',
    english: 'अंग्रेज़ी',
    gujarati: 'गुजराती',
    hindi: 'हिंदी',
    selectLanguage: 'भाषा चुनें',
    businessDetails: 'व्यवसाय विवरण',
    frames: 'फ्रेम्स',
    logout: 'लॉग आउट',
    notifications: 'सूचनाएं',
    subscription: 'सदस्यता',
    downloads: 'डाउनलोड्स',

    // Auth
    signIn: 'साइन इन',
    signUp: 'साइन अप',
    forgotPassword: 'पासवर्ड भूल गए',
    verifyOtp: 'OTP सत्यापित करें',
    email: 'ईमेल',
    password: 'पासवर्ड',
    sendOtp: 'OTP भेजें',
  },
};

export function translate(
  language: AppLanguage,
  key: string,
  params?: Record<string, string | number>,
): string {
  let text =
    TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en[key] ?? key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
    });
  }
  return text;
}
