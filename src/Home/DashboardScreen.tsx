import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Image,
  FlatList,
  Dimensions,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import { useFocusEffect } from '@react-navigation/native';

import Icon from '@react-native-vector-icons/ionicons';

import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { BottomTabParamList } from '../BottomTabNavigator';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUser } from '../api/auth';
import { getBusinesses } from '../api/business';
import { verifyBusinessAccount } from '../utils/businessGate';

import CreateScreen, { type ToolType } from './CreateScreen';
import UpcomingScreen from './UpcomingPosts';
import TemplateDetailScreen from './TemplateDetailScreen';

import { type Template, type AppLanguage } from './templates';
import {
  fetchAllDynamicTemplates,
  fetchTodayFestivalTemplates,
  getPreferredAppLanguage,
} from './templateApi';
import {
  getSectionInfo,
  getSectionTemplates,
  getTemplateSearchText,
  type InspiringMediaFilter,
  type SectionKey,
} from './sections';
import {
  ALL_INSPIRATION_FILTER_CATEGORIES,
  isInspirationPoolTemplate,
  matchesInspirationFilterCategory,
  type InspirationFilterCategory,
} from './inspirationRelated';
import {
  FESTIVAL_CALENDAR,
  fetchUpcomingFestivalsFromApi,
  selectTodayFestivalFromUpcoming,
  selectNextUniqueUpcomingFestivals,
  getFestivalTemplates,
  getCombinedFestivalTemplates,
  getFestivalDateLabel,
  getLocalizedFestivalName,
  normalizeFestivalKey,
  getFestivalEmoji,
  type Festival,
} from './festivals';
import {
  fetchTodayCalendarEvents,
  type TodayCalendarEvent,
} from '../api/templates';

type Props = BottomTabScreenProps<BottomTabParamList, 'Home'>;

const SCREEN_WIDTH = Dimensions.get('window').width;
const CONTENT_WIDTH = SCREEN_WIDTH - 40;
const SLIDE_GAP = 12;

const PURPLE = '#7C3AED';
const BUSINESS_EMOJI = '💼';
const BUSINESS_FALLBACK_TITLE = 'Business Category';
const GENERAL_BUSINESS_TITLE = 'Business';
const INSPIRATION_EMOJI = '🎨';
const INSPIRATION_TITLE = 'Inspiring Posters & Videos';
const INSPIRATION_CATEGORY = 'inspiring' as const;

const BRAND_LOGO = require('../Image/iiqt.png');

const HOME_SECTION_LIMIT = 6;
const HOME_UPCOMING_EVENT_LIMIT = 3;

const VIDEO_EXTENSION_REGEX = /\.(mp4|mov|m4v|webm)(\?|#|$)/i;

// Cloudinary Business Seed URLs (Hiring / Register Now / Coming Soon)
const CLOUDINARY_BUSINESS_SEED_URLS: string[] = [
  'https://res.cloudinary.com/aeonotef/image/upload/v1797675090/Electric_Blue_Navy_And_White_Corporate_Hiring_Jobs_Poster.png',
];

function titleFromCloudinaryUrl(url: string): string {
  const filename = url.split('/').pop()?.split('?')[0] ?? 'Business Poster';
  return filename
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

const CLOUDINARY_SEED_TEMPLATES: Template[] = CLOUDINARY_BUSINESS_SEED_URLS.map(
  (url, index) => {
    const title = titleFromCloudinaryUrl(url);
    return {
      id: `cloudinary-biz-${index}-${title.toLowerCase().replace(/\s+/g, '-')}`,
      title,
      category: 'business',
      subCategory: 'business',
      background: { uri: url },
      text: '',
      textColor: '#FFFFFF',
      tags: ['business', ...title.toLowerCase().split(/\s+/)],
    } as unknown as Template;
  },
);

const BUSINESS_SUB_FILTERS = [
  'All',
  'Hiring',
  'Register Now',
  'Coming Soon',
] as const;

type BusinessSubFilter = (typeof BUSINESS_SUB_FILTERS)[number];

const EXTRA_FESTIVAL_KEYWORDS = [
  'festival',
  'festivals',
  'festive',
  'diwali',
  'deepavali',
  'holi',
  'dhulandi',
  'navratri',
  'dussehra',
  'vijayadashami',
  'ganesh',
  'janmashtami',
  'eid',
  'ramadan',
  'ramzan',
  'christmas',
  'xmas',
  'raksha bandhan',
  'rakhi',
  'sankranti',
  'uttarayan',
  'pongal',
  'lohri',
  'onam',
  'baisakhi',
  'ugadi',
  'gudi padwa',
  'shivratri',
  'mahashivratri',
  'hanuman',
  'ram navami',
  'mahavir',
  'buddha purnima',
  'guru purnima',
  'ambedkar',
  'gandhi jayanti',
  'jayanti',
  'punyatithi',
  'independence day',
  'republic day',
  'mothers day',
  'fathers day',
  'teachers day',
  'womens day',
  'valentine',
  'new year',
  'dhanteras',
  'bhai dooj',
  'karwa chauth',
  'chhath',
  'durga puja',
  'saraswati',
  'lakshmi',
  'akshaya tritiya',
  'pateti',
  'muharram',
  'good friday',
  'easter',
  'greeting',
  'greetings',
  'wishes',
];

function getRemoteImageUri(
  background: Template['background'] | null | undefined,
): string | null {
  if (
    background &&
    typeof background === 'object' &&
    'uri' in background &&
    typeof (background as { uri?: unknown }).uri === 'string'
  ) {
    const uri = (background as { uri: string }).uri.trim();
    return uri.length > 0 ? uri : null;
  }
  return null;
}

function hasRenderableTemplateBackground(template: Template): boolean {
  const background = template?.background;
  return (
    typeof background === 'number' ||
    getRemoteImageUri(background) !== null
  );
}

function isVideoTemplate(template: Template): boolean {
  const raw = template as unknown as { mediaType?: unknown; type?: unknown };
  if (raw.mediaType === 'video' || raw.type === 'video') {
    return true;
  }
  const uri = getRemoteImageUri(template.background);
  return uri !== null && VIDEO_EXTENSION_REGEX.test(uri);
}

function normalizeCategoryText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function extractBusinessCategory(user: any): string {
  const raw =
    user?.businessCategory ??
    user?.business_category ??
    user?.businessCategoryName ??
    user?.category ??
    user?.businessType ??
    user?.business?.category ??
    user?.profile?.businessCategory;

  if (typeof raw === 'string') {
    return raw.trim();
  }
  if (raw && typeof raw === 'object') {
    return String(raw.name ?? raw.title ?? raw.label ?? '').trim();
  }
  return '';
}

function getFullMatchText(t: Template): string {
  const uri = getRemoteImageUri(t.background) ?? '';
  const filename = uri
    ? decodeURIComponent(uri.split('/').pop()?.split('?')[0] ?? '')
    : '';
  return `${getTemplateSearchText(t)} ${filename}`
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesHiringTemplate(t: Template): boolean {
  const s = getFullMatchText(t);
  return (
    s.includes('hiring') ||
    s.includes('vacancy') ||
    s.includes('vacancies') ||
    s.includes('recruit') ||
    s.includes('job') ||
    s.includes('career') ||
    s.includes('interview') ||
    s.includes('join our team') ||
    s.includes('staff wanted')
  );
}

function matchesRegisterNowTemplate(t: Template): boolean {
  const s = getFullMatchText(t);
  return (
    s.includes('register now') ||
    s.includes('register') ||
    s.includes('registration') ||
    s.includes('enroll') ||
    s.includes('enrol') ||
    s.includes('sign up') ||
    s.includes('signup') ||
    s.includes('admission') ||
    s.includes('apply now') ||
    s.includes('book now') ||
    s.includes('webinar') ||
    s.includes('workshop')
  );
}

function matchesComingSoonTemplate(t: Template): boolean {
  const s = getFullMatchText(t);
  return (
    s.includes('coming soon') ||
    s.includes('comming soon') ||
    s.includes('opening soon') ||
    s.includes('launching soon') ||
    s.includes('launch soon') ||
    s.includes('stay tuned') ||
    s.includes('opening shortly') ||
    s.includes('new launch') ||
    s.includes('teaser')
  );
}

function matchesBusinessSubFilter(
  t: Template,
  filter: BusinessSubFilter,
): boolean {
  if (filter === 'All') {
    return (
      matchesHiringTemplate(t) ||
      matchesRegisterNowTemplate(t) ||
      matchesComingSoonTemplate(t)
    );
  }
  switch (filter) {
    case 'Hiring':
      return matchesHiringTemplate(t);
    case 'Register Now':
      return matchesRegisterNowTemplate(t);
    case 'Coming Soon':
      return matchesComingSoonTemplate(t);
    default:
      return false;
  }
}

const BANNER_SLIDES = [
  {
    id: 'emerald-green',
    image: require('../Image/big_festivals_offers_emerald_green.jpg'),
  },
  {
    id: 'royal-blue',
    image: require('../Image/big_festivals_offers_royal_blue.jpg'),
  },
  {
    id: 'festivals-offers',
    image: require('../Image/big_festivals_offers.jpg'),
  },
];

const CREATE_OPTIONS: {
  type: ToolType;
  label: string;
  icon: string;
  bg: string;
  color: string;
}[] = [
    {
      type: 'photo',
      label: 'Photo',
      icon: 'images-outline',
      bg: '#E7F8EF',
      color: '#15966B',
    },
    {
      type: 'video',
      label: 'Video',
      icon: 'videocam-outline',
      bg: '#FFF0E3',
      color: '#E77A23',
    },
    {
      type: 'logo',
      label: 'Logo',
      icon: 'ribbon-outline',
      bg: '#FFE7ED',
      color: '#DB4268',
    },
    {
      type: 'i2v',
      label: 'Image to Video',
      icon: 'film-outline',
      bg: '#E4EEFF',
      color: '#3478E5',
    },
    {
      type: 'card',
      label: 'Digital Card',
      icon: 'card-outline',
      bg: '#EEE5FF',
      color: PURPLE,
    },
  ];

function createStyles(c: ThemeColors, topInset: number, tabBarHeight: number) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 6,
    },

    flexOne: {
      flex: 1,
    },

    fixedHeader: {
      paddingHorizontal: 20,
    },

    scrollContent: {
      paddingBottom: tabBarHeight + 24,
    },

    bannerListContent: {
      paddingHorizontal: 20,
    },

    section: {
      paddingHorizontal: 20,
    },

    header: {
      minHeight: 68,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },

    brand: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      marginRight: 8,
    },

    brandLogo: {
      width: 44,
      height: 44,
      flexShrink: 0,
      marginRight: 9,
      resizeMode: 'contain',
      opacity: 1,
      backgroundColor: 'transparent',
    },

    appName: {
      flexShrink: 1,
      color: c.text,
      fontSize: 18,
      fontWeight: '800',
    },

    profileButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      maxWidth: '48%',
    },

    profileName: {
      fontSize: 12,
      fontWeight: '700',
      color: c.text,
      maxWidth: 85,
    },

    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: PURPLE,
      alignItems: 'center',
      justifyContent: 'center',
    },

    avatarText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    search: {
      height: 47,
      borderRadius: 15,
      backgroundColor: c.iconBg,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      gap: 9,
      marginBottom: 16,
    },

    searchInput: {
      flex: 1,
      fontSize: 14,
      color: c.text,
      paddingVertical: 0,
    },

    quickActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 20,
    },

    quickItem: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
      gap: 7,
    },

    quickIcon: {
      width: '100%',
      height: 52,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },

    quickLabel: {
      fontSize: 10,
      color: c.text,
      fontWeight: '700',
      textAlign: 'center',
    },

    banner: {
      width: CONTENT_WIDTH,
      height: 216,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: '#EDE7F6',
    },

    bannerImage: {
      ...StyleSheet.absoluteFill,
      width: '100%',
      height: '100%',
    },

    bannerCreateButton: {
      position: 'absolute',
      left: 16,
      bottom: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: PURPLE,
      borderRadius: 26,
      paddingHorizontal: 16,
      paddingVertical: 10,
      elevation: 6,
    },

    bannerCreateText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
      marginTop: 11,
      marginBottom: 5,
    },

    dot: {
      width: 7,
      height: 7,
      borderRadius: 5,
      backgroundColor: '#CFC7DC',
    },

    activeDot: {
      width: 21,
      backgroundColor: PURPLE,
    },

    sectionBlock: {
      marginTop: 22,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },

    headingGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },

    sectionTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
    },

    sectionEmoji: {
      fontSize: 18,
    },

    festivalDate: {
      color: c.subText,
      fontSize: 12,
      marginTop: -6,
      marginBottom: 12,
    },

    viewAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingVertical: 5,
      paddingLeft: 8,
    },

    viewAllText: {
      color: PURPLE,
      fontSize: 12,
      fontWeight: '700',
    },

    todayListContainer: {
      marginHorizontal: -20,
    },

    todayListContent: {
      paddingHorizontal: 20,
      gap: 12,
    },

    todayCard: {
      width: 112,
      borderRadius: 14,
      backgroundColor: c.card,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    },

    todayImageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },

    templateGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
      columnGap: 8,
      rowGap: 10,
    },

    templateCard: {
      width: '31.5%',
      borderRadius: 14,
      backgroundColor: c.card,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    },

    templateImageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },

    templateImage: {
      width: '100%',
      height: '100%',
    },

    videoPlaceholder: {
      width: '100%',
      height: '100%',
      backgroundColor: '#1F1A2E',
      alignItems: 'center',
      justifyContent: 'center',
    },

    videoPlayBadge: {
      position: 'absolute',
      right: 6,
      bottom: 6,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(17, 24, 39, 0.72)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    filterScroll: {
      marginBottom: 10,
      flexGrow: 0,
    },

    filterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      gap: 8,
    },

    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 18,
      backgroundColor: c.iconBg,
      borderWidth: 1,
      borderColor: 'transparent',
    },

    filterChipActive: {
      backgroundColor: '#EDE9FE',
      borderColor: PURPLE,
    },

    filterChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: c.text,
    },

    filterChipTextActive: {
      color: PURPLE,
    },

    mediaFilterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },

    fillerBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
      backgroundColor: c.iconBg,
    },

    loadMoreRow: {
      alignItems: 'center',
      marginTop: 14,
      gap: 6,
    },

    emptyText: {
      color: c.subText,
      fontSize: 12,
      paddingVertical: 10,
    },

    categoryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 13,
      gap: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },

    categoryTitleGroup: {
      flex: 1,
    },

    backButton: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.iconBg,
    },

    categoryHeaderTitle: {
      flex: 1,
      fontSize: 19,
      fontWeight: '800',
      color: c.text,
    },

    categorySearch: {
      marginHorizontal: 20,
      marginTop: 16,
      marginBottom: 16,
    },

    categoryContent: {
      paddingHorizontal: 20,
      paddingBottom: tabBarHeight + 24,
    },

    categoryEmpty: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 55,
    },

    categoryEmptyText: {
      color: c.subText,
      fontSize: 14,
      marginTop: 12,
      textAlign: 'center',
    },
  });
}

export default function DashboardScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const styles = useMemo(
    () => createStyles(colors, insets.top, tabBarHeight),
    [colors, insets.top, tabBarHeight],
  );

  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templateLoadError, setTemplateLoadError] = useState('');
  const [profileName, setProfileName] = useState('DigitalPost User');
  const [businessCategory, setBusinessCategory] = useState('');
  const [businessName, setBusinessName] = useState('');

  const [todayCalendarEvents, setTodayCalendarEvents] = useState<
    TodayCalendarEvent[]
  >([]);
  const [allUpcomingFestivals, setAllUpcomingFestivals] = useState<Festival[]>(
    [],
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [upcomingLoading, setUpcomingLoading] = useState(true);
  const [upcomingError, setUpcomingError] = useState('');
  const [backendTodayTemplates, setBackendTodayTemplates] = useState<
    Template[]
  >([]);

  const [createType, setCreateType] = useState<ToolType | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const [showUpcoming, setShowUpcoming] = useState(false);

  const [detailList, setDetailList] = useState<Template[]>([]);
  const [detailIndex, setDetailIndex] = useState(0);
  const [detailFromInspiring, setDetailFromInspiring] = useState(false);

  // View All states
  const [selectedCategory, setSelectedCategory] = useState<SectionKey | null>(
    null,
  );
  const [selectedFestival, setSelectedFestival] = useState<Festival | null>(
    null,
  );
  const [showBusinessCategory, setShowBusinessCategory] = useState(false);
  const [showGeneralBusinessAll, setShowGeneralBusinessAll] = useState(false);
  const [businessSubFilter, setBusinessSubFilter] =
    useState<BusinessSubFilter>('All');

  const [categorySearch, setCategorySearch] = useState('');
  const [inspirationSubCategory, setInspirationSubCategory] =
    useState<InspirationFilterCategory>('All');
  const [inspirationMediaFilter, setInspirationMediaFilter] =
    useState<InspiringMediaFilter>('all');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [categoryPage, setCategoryPage] = useState(1);
  const [failedTemplateIds, setFailedTemplateIds] = useState<
    Record<string, boolean>
  >({});

  const markTemplateFailed = useCallback((id: string) => {
    setFailedTemplateIds(prev => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const loadingMoreRef = useRef(false);
  const bannerRef = useRef<FlatList<(typeof BANNER_SLIDES)[number]>>(null);
  const slideIndexRef = useRef(0);
  const mountedRef = useRef(true);
  const loadedLanguageRef = useRef<AppLanguage | null>(null);

  const now = useMemo(() => new Date(), []);

  const loadDashboardData = useCallback(
    async (targetLang: AppLanguage, force = false) => {
      if (!force && loadedLanguageRef.current === targetLang) {
        return;
      }
      loadedLanguageRef.current = targetLang;

      setTemplatesLoading(true);
      setUpcomingLoading(true);
      setTemplateLoadError('');
      setUpcomingError('');

      const [
        templatesRes,
        upcomingRes,
        todayEventsRes,
        todayTemplatesRes,
      ] = await Promise.allSettled([
        fetchAllDynamicTemplates({ language: targetLang }),
        fetchUpcomingFestivalsFromApi(targetLang, now),
        fetchTodayCalendarEvents(),
        fetchTodayFestivalTemplates(targetLang),
      ]);

      if (!mountedRef.current) return;

      if (templatesRes.status === 'fulfilled' && Array.isArray(templatesRes.value)) {
        setTemplates(templatesRes.value);
        setTemplateLoadError('');
      } else {
        setTemplates([]);
        setTemplateLoadError(
          'Unable to load templates from the backend. Check your internet connection and server.',
        );
      }
      setTemplatesLoading(false);

      if (upcomingRes.status === 'fulfilled' && upcomingRes.value) {
        setAllUpcomingFestivals(
          Array.isArray(upcomingRes.value.festivals)
            ? upcomingRes.value.festivals
            : [],
        );
        if (upcomingRes.value.hasError) {
          setUpcomingError('Unable to load upcoming festivals.');
        }
      } else {
        setAllUpcomingFestivals([]);
        setUpcomingError('Unable to load upcoming festivals.');
      }
      setUpcomingLoading(false);

      if (
        todayEventsRes.status === 'fulfilled' &&
        Array.isArray(todayEventsRes.value)
      ) {
        setTodayCalendarEvents(todayEventsRes.value);
      } else {
        setTodayCalendarEvents([]);
      }

      if (
        todayTemplatesRes.status === 'fulfilled' &&
        Array.isArray(todayTemplatesRes.value?.templates)
      ) {
        setBackendTodayTemplates(todayTemplatesRes.value.templates);
      } else {
        setBackendTodayTemplates([]);
      }
    },
    [now],
  );

  useEffect(() => {
    mountedRef.current = true;
    getPreferredAppLanguage().then(preferred => {
      if (!mountedRef.current) return;
      setLanguage(preferred);
      loadDashboardData(preferred, true);
    });

    return () => {
      mountedRef.current = false;
    };
  }, [loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getPreferredAppLanguage().then(preferred => {
        if (!active) return;
        setLanguage(preferred);
        if (
          loadedLanguageRef.current !== null &&
          loadedLanguageRef.current !== preferred
        ) {
          loadDashboardData(preferred);
        }
      });
      return () => {
        active = false;
      };
    }, [loadDashboardData]),
  );

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      try {
        const response = await getUser();
        const user =
          response?.user ??
          response?.data?.user ??
          response?.data ??
          response;

        if (mounted && user?.name) {
          setProfileName(user.name);
        }

        if (mounted) {
          let resolvedName = String(
            user?.businessName || user?.business_name || '',
          ).trim();
          let resolvedCat = extractBusinessCategory(user);
          const uid = String(user?._id || user?.id || '').trim();
          if (uid) {
            try {
              const businesses = await getBusinesses(uid);
              const activeBiz = Array.isArray(businesses) ? businesses[0] : null;
              if (activeBiz) {
                if (activeBiz.businessName) {
                  resolvedName = String(activeBiz.businessName).trim();
                }
                if (activeBiz.category) {
                  resolvedCat = String(activeBiz.category).trim();
                }
              }
            } catch {
              // Keep user-level fallback
            }
          }
          setBusinessName(resolvedName);
          setBusinessCategory(resolvedCat);
        }
      } catch (error: any) {
        console.log('Could not load profile:', error?.message);
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => {
        const next = (slideIndexRef.current + 1) % BANNER_SLIDES.length;
        slideIndexRef.current = next;
        setActiveSlide(next);
        bannerRef.current?.scrollToIndex({
          index: next,
          animated: true,
        });
      }, 3500);

      return () => clearInterval(timer);
    }, []),
  );

  const openProfile = () => {
    navigation.navigate('Profile' as never);
  };

  const openCreate = (type: ToolType = 'photo') => {
    setActiveTemplate(null);
    setCreateType(type);
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(false);
    setShowGeneralBusinessAll(false);
  };

  const openTemplate = async (
    template: Template,
    list: Template[] = [template],
    fromInspiring = false,
  ) => {
    const allowed = await verifyBusinessAccount(navigation);
    if (!allowed) return;
    const safeList = list.some(item => item.id === template.id)
      ? list
      : [template];

    setDetailList(safeList);
    setDetailIndex(safeList.findIndex(item => item.id === template.id));
    setDetailFromInspiring(prev =>
      fromInspiring || (prev && detailList.length > 0),
    );
  };

  const closeDetail = () => {
    setDetailList([]);
    setDetailIndex(0);
    setDetailFromInspiring(false);
  };

  const startCreateWithTemplate = (template: Template) => {
    closeDetail();
    setActiveTemplate(template);
    setCreateType(template.mediaType === 'video' ? 'video' : 'photo');
  };

  const activeDetail: Template | null = detailList[detailIndex] ?? null;

  const openCategory = (category: SectionKey, festival?: Festival) => {
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setBusinessSubFilter('All');
    setCategoryPage(1);
    setShowBusinessCategory(false);
    setShowGeneralBusinessAll(false);
    setSelectedFestival(festival ?? null);
    setSelectedCategory(category);
  };

  const openBusinessCategory = () => {
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setBusinessSubFilter('All');
    setCategoryPage(1);
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowGeneralBusinessAll(false);
    setShowBusinessCategory(true);
  };

  const openGeneralBusinessAll = () => {
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setBusinessSubFilter('All');
    setCategoryPage(1);
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(false);
    setShowGeneralBusinessAll(true);
  };

  const closeCategory = () => {
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(false);
    setShowGeneralBusinessAll(false);
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setBusinessSubFilter('All');
    setCategoryPage(1);
  };

  const searchTerm = query.trim().toLowerCase();

  const searchedTemplates = useMemo(
    () =>
      templates.filter(
        (template: Template) =>
          !searchTerm || getTemplateSearchText(template).includes(searchTerm),
      ),
    [templates, searchTerm],
  );

  const todayFestival: Festival | null = useMemo(
    () =>
      selectTodayFestivalFromUpcoming(
        allUpcomingFestivals,
        todayCalendarEvents,
        now,
      ),
    [allUpcomingFestivals, todayCalendarEvents, now],
  );

  const upcomingFestivals: Festival[] = useMemo(
    () =>
      selectNextUniqueUpcomingFestivals(
        allUpcomingFestivals,
        HOME_UPCOMING_EVENT_LIMIT,
        now,
      ).slice(0, HOME_UPCOMING_EVENT_LIMIT),
    [allUpcomingFestivals, now],
  );

  // Build festival keyword set so zero festival templates sneak into Business section
  const festivalKeywordSet = useMemo(() => {
    const set = new Set<string>(EXTRA_FESTIVAL_KEYWORDS);
    FESTIVAL_CALENDAR.forEach(f => {
      if (f.name) set.add(f.name.toLowerCase());
      if (f.key) set.add(f.key.toLowerCase());
      (f.keywords ?? []).forEach(kw => {
        if (kw && kw.trim().length > 2) set.add(kw.trim().toLowerCase());
      });
    });
    allUpcomingFestivals.forEach(f => {
      if (f.name) set.add(f.name.toLowerCase());
      if (f.key) set.add(f.key.toLowerCase());
      (f.keywords ?? []).forEach(kw => {
        if (kw && kw.trim().length > 2) set.add(kw.trim().toLowerCase());
      });
    });
    return Array.from(set);
  }, [allUpcomingFestivals]);

  const isFestivalRelatedTemplate = useCallback(
    (t: Template): boolean => {
      const cat = normalizeCategoryText(t.category);
      if (
        cat === 'festival' ||
        cat === 'festivals' ||
        cat === 'greeting' ||
        cat === 'greetings' ||
        cat === 'devotional' ||
        cat === 'wishes'
      ) {
        return true;
      }
      const fullText = getFullMatchText(t);
      return festivalKeywordSet.some(kw => fullText.includes(kw));
    },
    [festivalKeywordSet],
  );

  // 1. TODAY'S POST
  const todayTemplates: Template[] = useMemo(() => {
    if (!todayFestival) return [];

    const byId = new Map<string, Template>();
    const apiTodayMatches = [
      ...backendTodayTemplates,
      ...(todayFestival.templates || []),
    ].filter(
      t =>
        t &&
        t.id &&
        (!searchTerm || getTemplateSearchText(t).includes(searchTerm)),
    );

    const matchedCatalog = getFestivalTemplates(todayFestival, searchedTemplates);

    [...matchedCatalog, ...apiTodayMatches].forEach(tpl => {
      if (tpl && tpl.id && !byId.has(tpl.id)) {
        byId.set(tpl.id, tpl);
      }
    });

    return Array.from(byId.values());
  }, [backendTodayTemplates, todayFestival, searchedTemplates, searchTerm]);

  // 3. USER'S BUSINESS CATEGORY (Fixed filter syntax)
  const businessCategoryTemplates: Template[] = useMemo(() => {
    const term = normalizeCategoryText(businessCategory);

    if (term) {
      const matched = searchedTemplates.filter(template => {
        const category = normalizeCategoryText(template.category);
        return (
          (category === term || getTemplateSearchText(template).includes(term)) &&
          (hasRenderableTemplateBackground(template) || isVideoTemplate(template))
        );
      });
      if (matched.length > 0) {
        return matched;
      }
    }

    return searchedTemplates.filter(
      template =>
        normalizeCategoryText(template.category) === 'business' &&
        (hasRenderableTemplateBackground(template) || isVideoTemplate(template)),
    );
  }, [businessCategory, searchedTemplates]);

  const businessCategoryHeading =
    businessCategory || businessName || BUSINESS_FALLBACK_TITLE;

  // 4. INSPIRING POSTERS & VIDEOS
  const inspirationPool: Template[] = useMemo(() => {
    const byId = new Map<string, Template>();
    const fromSection = getSectionTemplates(
      INSPIRATION_CATEGORY,
      searchedTemplates,
      businessCategory,
    );
    fromSection.forEach(item => {
      if (item && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    });
    searchedTemplates.forEach(template => {
      if (template && !byId.has(template.id) && isInspirationPoolTemplate(template)) {
        byId.set(template.id, template);
      }
    });
    return Array.from(byId.values());
  }, [searchedTemplates, businessCategory]);

  const inspirationTemplates: Template[] = useMemo(
    () =>
      inspirationPool.filter(
        template =>
          hasRenderableTemplateBackground(template) || isVideoTemplate(template),
      ),
    [inspirationPool],
  );

  // 5. BUSINESS: ONLY Hiring, Register Now & Coming Soon (NO festivals, NO old local templates)
  const buildBusinessSectionList = useCallback(
    (sourceList: Template[], applyMainSearch: boolean): Template[] => {
      const byUri = new Map<string, Template>();

      sourceList.forEach(t => {
        const uri = getRemoteImageUri(t.background);
        if (!uri) return;
        if (isFestivalRelatedTemplate(t)) return;
        if (
          matchesHiringTemplate(t) ||
          matchesRegisterNowTemplate(t) ||
          matchesComingSoonTemplate(t)
        ) {
          if (!byUri.has(uri)) {
            byUri.set(uri, t);
          }
        }
      });

      CLOUDINARY_SEED_TEMPLATES.forEach(seed => {
        if (
          !applyMainSearch ||
          !searchTerm ||
          getFullMatchText(seed).includes(searchTerm)
        ) {
          const uri = getRemoteImageUri(seed.background);
          if (uri && !byUri.has(uri)) {
            byUri.set(uri, seed);
          }
        }
      });

      return Array.from(byUri.values());
    },
    [isFestivalRelatedTemplate, searchTerm],
  );

  const generalBusinessTemplates: Template[] = useMemo(
    () => buildBusinessSectionList(searchedTemplates, true),
    [buildBusinessSectionList, searchedTemplates],
  );

  // View All data
  const allSelectedTemplates: Template[] = useMemo(() => {
    if (showBusinessCategory) {
      return businessCategoryTemplates;
    }
    if (showGeneralBusinessAll) {
      return buildBusinessSectionList(templates, false);
    }
    if (!selectedCategory) {
      return [];
    }
    if (selectedFestival) {
      return getCombinedFestivalTemplates(selectedFestival, templates);
    }
    if (selectedCategory === INSPIRATION_CATEGORY) {
      const byId = new Map<string, Template>();
      getSectionTemplates(selectedCategory, templates, businessCategory).forEach(
        item => {
          if (item && !byId.has(item.id)) byId.set(item.id, item);
        },
      );
      templates.forEach(item => {
        if (item && !byId.has(item.id) && isInspirationPoolTemplate(item)) {
          byId.set(item.id, item);
        }
      });
      return Array.from(byId.values());
    }
    return getSectionTemplates(selectedCategory, templates, businessCategory);
  }, [
    showBusinessCategory,
    businessCategoryTemplates,
    showGeneralBusinessAll,
    buildBusinessSectionList,
    selectedCategory,
    selectedFestival,
    templates,
    businessCategory,
  ]);

  const filteredCategoryTemplates = useMemo(
    () =>
      allSelectedTemplates.filter((template: Template) => {
        if (
          selectedCategory === INSPIRATION_CATEGORY &&
          !showBusinessCategory &&
          !selectedFestival &&
          !showGeneralBusinessAll
        ) {
          if (!matchesInspirationFilterCategory(template, inspirationSubCategory)) {
            return false;
          }
          const videoItem = isVideoTemplate(template);
          if (inspirationMediaFilter === 'image' && videoItem) {
            return false;
          }
          if (inspirationMediaFilter === 'video' && !videoItem) {
            return false;
          }
        }
        if (showGeneralBusinessAll) {
          if (!matchesBusinessSubFilter(template, businessSubFilter)) {
            return false;
          }
        }
        const term = categorySearch.trim().toLowerCase();
        return !term || getFullMatchText(template).includes(term);
      }),
    [
      allSelectedTemplates,
      selectedCategory,
      showBusinessCategory,
      selectedFestival,
      showGeneralBusinessAll,
      inspirationSubCategory,
      inspirationMediaFilter,
      businessSubFilter,
      categorySearch,
    ],
  );

  const FILTER_PAGE_SIZE = 12;
  const pagedCategoryTemplates = useMemo(
    () => filteredCategoryTemplates.slice(0, categoryPage * FILTER_PAGE_SIZE),
    [filteredCategoryTemplates, categoryPage],
  );

  const renderTemplateCard = (template: Template, list: Template[]) => {
    const remoteUri = getRemoteImageUri(template.background);
    const hasLocalImage =
      template.background && typeof template.background === 'number';
    const videoItem = isVideoTemplate(template);

    if (
      failedTemplateIds[template.id] ||
      (!remoteUri && !hasLocalImage && !videoItem)
    ) {
      return null;
    }

    const isVideoFile = remoteUri !== null && VIDEO_EXTENSION_REGEX.test(remoteUri);
    const posterUri = remoteUri && !isVideoFile ? remoteUri : null;

    return (
      <Pressable
        key={template.id}
        style={({ pressed }) => [
          styles.templateCard,
          pressed && { opacity: 0.75 },
        ]}
        onPress={() => openTemplate(template, list)}
        accessibilityRole="button"
        accessibilityLabel={`Use template ${template.title}`}
      >
        <View style={styles.templateImageBox}>
          {posterUri ? (
            <FastImage
              source={{
                uri: posterUri,
                priority: 'normal',
                cache: 'immutable',
              }}
              style={styles.templateImage}
              objectFit="cover"
              onError={() => markTemplateFailed(template.id)}
            />
          ) : hasLocalImage ? (
            <Image
              source={template.background}
              style={styles.templateImage}
              resizeMode="cover"
            />
          ) : videoItem ? (
            <View style={styles.videoPlaceholder}>
              <Icon name="play" size={26} color="#FFFFFF" />
            </View>
          ) : (
            <View style={styles.fillerBox} />
          )}

          {videoItem && posterUri && (
            <View style={styles.videoPlayBadge}>
              <Icon name="play" size={13} color="#FFFFFF" />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  const renderTemplateGrid = (data: Template[]) => (
    <View style={styles.templateGrid}>
      {data.map(item => renderTemplateCard(item, data))}
    </View>
  );

  const renderInspirationTile = (template: Template, list: Template[]) => {
    const remoteUri = getRemoteImageUri(template.background);
    const hasLocalImage =
      template.background && typeof template.background === 'number';
    const isVideoFile = remoteUri !== null && VIDEO_EXTENSION_REGEX.test(remoteUri);
    const posterUri = remoteUri && !isVideoFile ? remoteUri : null;
    const isVideoItem = isVideoFile || template.mediaType === 'video';

    if (
      failedTemplateIds[template.id] ||
      (!posterUri && !hasLocalImage && !isVideoItem)
    ) {
      return null;
    }

    return (
      <Pressable
        key={template.id}
        style={({ pressed }) => [
          styles.templateCard,
          pressed && { opacity: 0.75 },
        ]}
        onPress={() => openTemplate(template, list, true)}
        accessibilityRole="button"
        accessibilityLabel={`Use template ${template.title}`}
      >
        <View style={styles.templateImageBox}>
          {posterUri ? (
            <FastImage
              source={{
                uri: posterUri,
                priority: 'normal',
                cache: 'immutable',
              }}
              style={styles.templateImage}
              objectFit="cover"
              onError={() => markTemplateFailed(template.id)}
            />
          ) : hasLocalImage ? (
            <Image
              source={template.background}
              style={styles.templateImage}
              resizeMode="cover"
            />
          ) : isVideoItem ? (
            <View style={styles.videoPlaceholder}>
              <Icon name="play" size={26} color="#FFFFFF" />
            </View>
          ) : (
            <View style={styles.fillerBox} />
          )}

          {isVideoItem && posterUri && (
            <View style={styles.videoPlayBadge}>
              <Icon name="play" size={13} color="#FFFFFF" />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  const renderTodayTemplateCard = (template: Template) => {
    const remoteUri = getRemoteImageUri(template.background);
    if (failedTemplateIds[template.id]) return null;

    return (
      <Pressable
        key={template.id}
        style={({ pressed }) => [
          styles.todayCard,
          pressed && { opacity: 0.75 },
        ]}
        onPress={() => openTemplate(template, todayTemplates)}
        accessibilityRole="button"
      >
        <View style={styles.todayImageBox}>
          {remoteUri ? (
            <FastImage
              source={{
                uri: remoteUri,
                priority: 'normal',
                cache: 'immutable',
              }}
              style={styles.templateImage}
              objectFit="cover"
              onError={() => markTemplateFailed(template.id)}
            />
          ) : template.background && typeof template.background === 'number' ? (
            <Image
              source={template.background}
              style={styles.templateImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.fillerBox} />
          )}
        </View>
      </Pressable>
    );
  };

  const renderSectionShell = (
    key: string,
    title: string,
    emoji: string,
    onViewAll: (() => void) | null,
    children: React.ReactNode,
  ) => (
    <View style={[styles.section, styles.sectionBlock]} key={key}>
      <View style={styles.sectionHeader}>
        <View style={styles.headingGroup}>
          <Text style={styles.sectionTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.sectionEmoji}>{emoji}</Text>
        </View>

        {onViewAll && (
          <Pressable
            style={styles.viewAllButton}
            onPress={onViewAll}
            accessibilityRole="button"
            accessibilityLabel={`View all ${title}`}
          >
            <Text style={styles.viewAllText}>View All</Text>
            <Icon name="chevron-forward" size={16} color={PURPLE} />
          </Pressable>
        )}
      </View>

      {children}
    </View>
  );

  const renderFestivalSection = (festival: Festival, data: Template[]) => {
    const localizedName = getLocalizedFestivalName(festival, language);
    const festivalNameMatchesSearch =
      !searchTerm ||
      localizedName.toLowerCase().includes(searchTerm) ||
      festival.name.toLowerCase().includes(searchTerm) ||
      festival.key.toLowerCase().includes(searchTerm);

    if (searchTerm && data.length === 0 && !festivalNameMatchesSearch) {
      return null;
    }

    const displayTemplates =
      searchTerm && data.length === 0 && festivalNameMatchesSearch
        ? getCombinedFestivalTemplates(festival, templates)
          .filter(hasRenderableTemplateBackground)
          .slice(0, HOME_SECTION_LIMIT)
        : data;

    return renderSectionShell(
      `festival-${festival.key}-${festival.date}`,
      localizedName,
      festival.emoji,
      () => openCategory(festival.key as SectionKey, festival),
      <>
        <Text style={styles.festivalDate}>
          {getFestivalDateLabel(festival, now)}
        </Text>

        {displayTemplates.length > 0 ? (
          renderTemplateGrid(displayTemplates)
        ) : (
          <Text style={styles.emptyText}>
            {templatesLoading
              ? 'Loading templates...'
              : 'No templates yet for this festival.'}
          </Text>
        )}
      </>,
    );
  };

  if (showUpcoming) {
    return (
      <UpcomingScreen
        onBack={() => setShowUpcoming(false)}
        onPostPress={festivalName => {
          setShowUpcoming(false);
          if (festivalName) {
            const targetKey = normalizeFestivalKey(festivalName);
            const matched = allUpcomingFestivals.find(
              f => f.key === targetKey,
            );
            const resolvedFestival: Festival = matched || {
              key: targetKey,
              name: festivalName,
              emoji: getFestivalEmoji(festivalName, targetKey),
              date: '',
              keywords: [festivalName.toLowerCase()],
            };
            openCategory(targetKey as SectionKey, resolvedFestival);
          } else {
            openCreate('photo');
          }
        }}
      />
    );
  }

  if (activeDetail) {
    return (
      <TemplateDetailScreen
        template={activeDetail}
        allTemplates={templates}
        showMoreLikeThis={detailFromInspiring}
        onBack={closeDetail}
        onUse={startCreateWithTemplate}
        onOpenTemplate={(item, list) =>
          openTemplate(item, list, detailFromInspiring)
        }
      />
    );
  }

  if (createType !== null) {
    return (
      <CreateScreen
        type={createType}
        template={activeTemplate ?? undefined}
        onBack={() => {
          setCreateType(null);
          setActiveTemplate(null);
        }}
      />
    );
  }

  // VIEW ALL SCREEN
  if (
    selectedCategory !== null ||
    showBusinessCategory ||
    showGeneralBusinessAll
  ) {
    const info = showBusinessCategory
      ? {
        title: businessCategoryHeading,
        emoji: BUSINESS_EMOJI,
        pageTitle: `${BUSINESS_EMOJI} All ${businessCategoryHeading} Templates`,
      }
      : showGeneralBusinessAll
        ? {
          title: GENERAL_BUSINESS_TITLE,
          emoji: '🏢',
          pageTitle: '🏢 All Business Templates',
        }
        : selectedFestival
          ? (() => {
            const localizedName = getLocalizedFestivalName(
              selectedFestival,
              language,
            );
            return {
              title: localizedName,
              emoji: selectedFestival.emoji,
              pageTitle: `${selectedFestival.emoji} All ${localizedName} Templates`,
            };
          })()
          : getSectionInfo(selectedCategory as SectionKey);

    return (
      <View style={styles.screen}>
        <View style={styles.categoryHeader}>
          <Pressable
            style={styles.backButton}
            onPress={closeCategory}
            accessibilityRole="button"
            accessibilityLabel="Back to dashboard"
          >
            <Icon name="arrow-back" size={22} color={colors.text} />
          </Pressable>

          <View style={styles.categoryTitleGroup}>
            <Text style={styles.categoryHeaderTitle}>{info.pageTitle}</Text>
          </View>
        </View>

        <View style={[styles.search, styles.categorySearch]}>
          <Icon name="search-outline" size={20} color={colors.subText} />

          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${info.title.toLowerCase()}...`}
            placeholderTextColor={colors.subText}
            value={categorySearch}
            onChangeText={text => {
              setCategorySearch(text);
              setCategoryPage(1);
            }}
            returnKeyType="search"
            autoCorrect={false}
          />

          {categorySearch.length > 0 && (
            <Pressable
              onPress={() => {
                setCategorySearch('');
                setCategoryPage(1);
              }}
            >
              <Icon name="close-circle" size={19} color={colors.subText} />
            </Pressable>
          )}
        </View>

        {selectedCategory === INSPIRATION_CATEGORY &&
          !showBusinessCategory &&
          !selectedFestival &&
          !showGeneralBusinessAll && (
            <>
              <View style={[styles.mediaFilterRow, styles.section]}>
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'image', label: 'Posters' },
                    { key: 'video', label: 'Videos' },
                  ] as const
                ).map(tab => {
                  const active = inspirationMediaFilter === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => {
                        setInspirationMediaFilter(tab.key);
                        setCategoryPage(1);
                      }}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterScroll}
                contentContainerStyle={styles.filterRow}
              >
                {ALL_INSPIRATION_FILTER_CATEGORIES.map(subCat => {
                  const isSelected = inspirationSubCategory === subCat;
                  return (
                    <Pressable
                      key={subCat}
                      onPress={() => {
                        setInspirationSubCategory(subCat);
                        setCategoryPage(1);
                      }}
                      style={[
                        styles.filterChip,
                        isSelected && styles.filterChipActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Filter by ${subCat}`}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          isSelected && styles.filterChipTextActive,
                        ]}
                      >
                        {subCat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          )}

        {showGeneralBusinessAll && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            {BUSINESS_SUB_FILTERS.map(subCat => {
              const isSelected = businessSubFilter === subCat;
              return (
                <Pressable
                  key={subCat}
                  onPress={() => {
                    setBusinessSubFilter(subCat);
                    setCategoryPage(1);
                  }}
                  style={[
                    styles.filterChip,
                    isSelected && styles.filterChipActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter business by ${subCat}`}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {subCat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <ScrollView
          style={styles.flexOne}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.categoryContent}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            const { layoutMeasurement, contentOffset, contentSize } =
              nativeEvent;
            const isNearBottom =
              layoutMeasurement.height + contentOffset.y >=
              contentSize.height - 220;
            if (
              isNearBottom &&
              !loadingMoreRef.current &&
              pagedCategoryTemplates.length < filteredCategoryTemplates.length
            ) {
              loadingMoreRef.current = true;
              setIsLoadingMore(true);
              setCategoryPage(prev => prev + 1);
              setTimeout(() => {
                loadingMoreRef.current = false;
                setIsLoadingMore(false);
              }, 150);
            }
          }}
        >
          {filteredCategoryTemplates.length > 0 ? (
            <>
              {selectedCategory === INSPIRATION_CATEGORY &&
                !showBusinessCategory &&
                !selectedFestival &&
                !showGeneralBusinessAll ? (
                <View style={styles.templateGrid}>
                  {pagedCategoryTemplates.map(item =>
                    renderInspirationTile(item, filteredCategoryTemplates),
                  )}
                </View>
              ) : (
                renderTemplateGrid(pagedCategoryTemplates)
              )}

              {isLoadingMore &&
                pagedCategoryTemplates.length <
                filteredCategoryTemplates.length && (
                  <View style={styles.loadMoreRow}>
                    <ActivityIndicator size="small" color={PURPLE} />
                  </View>
                )}
            </>
          ) : (
            <View style={styles.categoryEmpty}>
              <Icon name="images-outline" size={45} color={colors.subText} />
              <Text style={styles.categoryEmptyText}>
                No templates available in this category.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  // MAIN DASHBOARD
  const inspirationShown = inspirationTemplates.slice(0, HOME_SECTION_LIMIT);
  const businessShown = generalBusinessTemplates.slice(0, HOME_SECTION_LIMIT);

  return (
    <View style={styles.screen}>
      <View style={styles.fixedHeader}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image
              source={BRAND_LOGO}
              style={styles.brandLogo}
              resizeMode="contain"
              fadeDuration={0}
              accessibilityLabel="Digital Content logo"
            />
            <Text style={styles.appName} numberOfLines={1}>
              Digital Content
            </Text>
          </View>

          <Pressable
            style={styles.profileButton}
            onPress={openProfile}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <Text style={styles.profileName} numberOfLines={1}>
              {profileName}
            </Text>

            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {profileName
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map(word => word.charAt(0).toUpperCase())
                  .join('') || 'U'}
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.search}>
          <Icon name="search-outline" size={20} color={colors.subText} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Diwali, thoughts, business..."
            placeholderTextColor={colors.subText}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />
        </View>

        <View style={styles.quickActions}>
          {CREATE_OPTIONS.map(option => (
            <Pressable
              key={option.type}
              style={styles.quickItem}
              onPress={() => openCreate(option.type)}
              accessibilityRole="button"
              accessibilityLabel={`Create ${option.label}`}
            >
              <View style={[styles.quickIcon, { backgroundColor: option.bg }]}>
                <Icon
                  name={option.icon as any}
                  size={23}
                  color={option.color}
                />
              </View>

              <Text style={styles.quickLabel} numberOfLines={2}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <FlatList
          ref={bannerRef}
          data={BANNER_SLIDES}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CONTENT_WIDTH + SLIDE_GAP}
          decelerationRate="fast"
          contentContainerStyle={styles.bannerListContent}
          keyExtractor={item => item.id}
          getItemLayout={(_, index) => ({
            length: CONTENT_WIDTH + SLIDE_GAP,
            offset: (CONTENT_WIDTH + SLIDE_GAP) * index,
            index,
          })}
          onMomentumScrollEnd={event => {
            const index = Math.round(
              event.nativeEvent.contentOffset.x /
              (CONTENT_WIDTH + SLIDE_GAP),
            );
            const safeIndex = Math.max(
              0,
              Math.min(index, BANNER_SLIDES.length - 1),
            );
            slideIndexRef.current = safeIndex;
            setActiveSlide(safeIndex);
          }}
          renderItem={({ item }) => (
            <Pressable
              style={styles.banner}
              onPress={() => openCreate('photo')}
              accessibilityRole="button"
            >
              <Image
                source={item.image}
                style={styles.bannerImage}
                resizeMode="cover"
              />

              <Pressable
                style={({ pressed }) => [
                  styles.bannerCreateButton,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => openCreate('photo')}
                accessibilityRole="button"
              >
                <Text style={styles.bannerCreateText}>Create Post</Text>
                <Icon name="arrow-forward" size={18} color="#FFFFFF" />
              </Pressable>
            </Pressable>
          )}
        />

        {!searchTerm && (
          <View style={styles.dots}>
            {BANNER_SLIDES.map((slide, index) => (
              <Pressable
                key={slide.id}
                onPress={() => {
                  slideIndexRef.current = index;
                  setActiveSlide(index);
                  bannerRef.current?.scrollToIndex({
                    index,
                    animated: true,
                  });
                }}
                style={[
                  styles.dot,
                  activeSlide === index && styles.activeDot,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Show banner ${index + 1}`}
              />
            ))}
          </View>
        )}

        {/* STEP 1: TODAY'S POST */}
        <View style={[styles.section, styles.sectionBlock]}>
          <View style={styles.sectionHeader}>
            <View style={styles.headingGroup}>
              <Text style={styles.sectionTitle}>
                {todayFestival
                  ? `${getLocalizedFestivalName(todayFestival, language)} Today`
                  : "Today's Post"}
              </Text>
              <Text style={styles.sectionEmoji}>
                {todayFestival?.emoji ?? '✨'}
              </Text>
            </View>

            <Pressable
              style={styles.viewAllButton}
              onPress={() => setShowUpcoming(true)}
              accessibilityRole="button"
            >
              <Text style={styles.viewAllText}>Upcoming</Text>
              <Icon name="chevron-forward" size={15} color={PURPLE} />
            </Pressable>
          </View>

          {todayTemplates.length > 0 ? (
            <FlatList
              horizontal
              data={todayTemplates}
              keyExtractor={item => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.todayListContent}
              style={styles.todayListContainer}
              renderItem={({ item }) => renderTodayTemplateCard(item)}
            />
          ) : (
            <Text style={styles.emptyText}>
              {templateLoadError ||
                (templatesLoading
                  ? 'Loading templates...'
                  : todayFestival
                    ? "No templates for today's festival yet."
                    : 'Today no festival.')}
            </Text>
          )}
        </View>

        {/* STEP 2: FESTIVALS */}
        {upcomingLoading && upcomingFestivals.length === 0 ? (
          <View style={[styles.section, styles.sectionBlock]}>
            <ActivityIndicator size="small" color={PURPLE} />
          </View>
        ) : upcomingFestivals.length > 0 ? (
          upcomingFestivals.map(festival =>
            renderFestivalSection(
              festival,
              getCombinedFestivalTemplates(festival, searchedTemplates)
                .filter(hasRenderableTemplateBackground)
                .slice(0, HOME_SECTION_LIMIT),
            ),
          )
        ) : upcomingError ? (
          <View style={[styles.section, styles.sectionBlock]}>
            <Text style={styles.emptyText}>{upcomingError}</Text>
          </View>
        ) : null}

        {/* STEP 3: BUSINESS CATEGORY */}
        {renderSectionShell(
          `business-category-${businessCategoryHeading}`,
          businessCategoryHeading,
          BUSINESS_EMOJI,
          openBusinessCategory,
          businessCategoryTemplates.length > 0 ? (
            renderTemplateGrid(
              businessCategoryTemplates.slice(0, HOME_SECTION_LIMIT),
            )
          ) : (
            <Text style={styles.emptyText}>
              {templatesLoading
                ? 'Loading templates...'
                : businessCategory
                  ? `No templates yet for ${businessCategory}.`
                  : 'No business category templates yet.'}
            </Text>
          ),
        )}

        {/* STEP 4: INSPIRING POSTERS & VIDEOS */}
        {renderSectionShell(
          'post-and-templates',
          INSPIRATION_TITLE,
          INSPIRATION_EMOJI,
          () => openCategory(INSPIRATION_CATEGORY),
          inspirationShown.length > 0 ? (
            <View style={styles.templateGrid}>
              {inspirationShown.map(item =>
                renderInspirationTile(item, inspirationTemplates),
              )}
            </View>
          ) : (
            <Text style={styles.emptyText}>
              {templatesLoading
                ? 'Loading inspiring posters & videos...'
                : 'No inspiring posters or videos yet.'}
            </Text>
          ),
        )}

        {/* STEP 5: BUSINESS (Only 6 outside; Hiring, Register Now & Coming Soon only — rest in View All) */}
        {renderSectionShell(
          'general-business-section',
          GENERAL_BUSINESS_TITLE,
          '🏢',
          openGeneralBusinessAll,
          businessShown.length > 0 ? (
            renderTemplateGrid(businessShown)
          ) : (
            <Text style={styles.emptyText}>
              {templatesLoading
                ? 'Loading business templates...'
                : 'No hiring, register now, or coming soon templates yet.'}
            </Text>
          ),
        )}
      </ScrollView>
    </View>
  );
}