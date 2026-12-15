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
const BUSINESS_FALLBACK_TITLE = 'Business';
const INSPIRATION_EMOJI = '🎨';
const INSPIRATION_TITLE = 'Inspiring Posters & Videos';
const INSPIRATION_CATEGORY = 'inspiring' as const;
const FILTER_PAGE_SIZE = 12;

// DashboardScreen.tsx is in src/Home, so this resolves to:
// D:\\InnovateIQ\\src\\Image\\iiqt.png
const BRAND_LOGO = require('../Image/iiqt.png');

// 👇 Dashboard par pratyek section ma ketla templates dekhava (max)
const HOME_SECTION_LIMIT = 6;
const HOME_UPCOMING_EVENT_LIMIT = 3;

const VIDEO_EXTENSION_REGEX = /\.(mp4|mov|m4v|webm)(\?|#|$)/i;

function getRemoteImageUri(background: Template['background'] | null | undefined): string | null {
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

// Festival cards should only show templates that have an actual image background.
function hasRenderableTemplateBackground(template: Template): boolean {
  const background = template?.background;
  return (
    typeof background === 'number' ||
    getRemoteImageUri(background) !== null
  );
}

// Template video chhe ke nahi: mediaType/type field, athva URI ma video extension
function isVideoTemplate(template: Template): boolean {
  const raw = template as unknown as { mediaType?: unknown; type?: unknown };
  if (raw.mediaType === 'video' || raw.type === 'video') {
    return true;
  }
  const uri = getRemoteImageUri(template.background);
  return uri !== null && VIDEO_EXTENSION_REGEX.test(uri);
}

// Category text ne compare karva mate normalize karvu (trim + lowercase)
function normalizeCategoryText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

// Profile user object mathi business category kaadhvi, ghana possible key names par check karvu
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

// ==============================
// BANNER SLIDES
// ==============================

const SLIDES = [
  {
    id: '1',
    image:
      'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: '2',
    image:
      'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: '3',
    image:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: '4',
    image:
      'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85',
  },
  {
    id: '5',
    image:
      'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=85',
  },
];

// ==============================
// CREATE OPTIONS
// ==============================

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

// ==============================
// STYLES
// ==============================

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
      // Tab bar height keeps the last row above the bottom tabs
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

    // Keep the logo visible and prevent the title from shrinking it.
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

    // Banner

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

    // Sections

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

    // Today's Post

    todayListContainer: {
      marginHorizontal: -20,
    },

    todayListContent: {
      paddingHorizontal: 20,
      gap: 12,
    },

    todayCard: {
      width: 110,
    },

    todayImageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },

    todayName: {
      color: c.text,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 6,
      textAlign: 'center',
    },

    // Template Grid

    templateGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
      columnGap: 7,
      rowGap: 14,
    },

    templateCard: {
      width: '31.5%',
    },

    templateImageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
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

    aiBannerButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#F5F3FF',
      borderWidth: 1,
      borderColor: '#DDD6FE',
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginBottom: 14,
    },

    aiBannerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },

    aiBannerIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: PURPLE,
      alignItems: 'center',
      justifyContent: 'center',
    },

    aiBannerTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: '#4C1D95',
    },

    aiBannerSub: {
      fontSize: 11,
      color: '#6D28D9',
      marginTop: 1,
    },

    stateCard: {
      borderRadius: 14,
      backgroundColor: c.iconBg,
      padding: 16,
      alignItems: 'center',
      gap: 8,
    },

    stateButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 16,
      backgroundColor: PURPLE,
    },

    stateButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },

    loadMoreRow: {
      alignItems: 'center',
      marginTop: 14,
    },

    fillerBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
      backgroundColor: c.iconBg,
    },

    templateName: {
      color: c.text,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 6,
    },

    emptyText: {
      color: c.subText,
      fontSize: 12,
      paddingVertical: 10,
    },

    // View All Page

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

    categoryCount: {
      fontSize: 11,
      color: c.subText,
      marginTop: 3,
    },

    categorySearch: {
      marginHorizontal: 20,
      marginTop: 16,
      marginBottom: 16,
    },

    categoryContent: {
      paddingHorizontal: 20,
      // Tab bar height keeps the last row of the View All page visible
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

// ==============================
// DASHBOARD SCREEN
// ==============================

export default function DashboardScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const styles = useMemo(
    () => createStyles(colors, insets.top, tabBarHeight),
    [colors, insets.top, tabBarHeight],
  );

  // ==============================
  // STATES
  // ==============================

  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templateLoadError, setTemplateLoadError] = useState('');
  const [profileName, setProfileName] = useState('DigitalPost User');
  const [businessCategory, setBusinessCategory] = useState('');

  const [activeSlide, setActiveSlide] = useState(0);

  const [todayCalendarEvents, setTodayCalendarEvents] = useState<TodayCalendarEvent[]>([]);
  const [allUpcomingFestivals, setAllUpcomingFestivals] = useState<Festival[]>([]);
  const [upcomingLoading, setUpcomingLoading] = useState(true);
  const [upcomingError, setUpcomingError] = useState('');
  const [backendTodayTemplates, setBackendTodayTemplates] = useState<Template[]>([]);

  const [createType, setCreateType] = useState<ToolType | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);

  const [showUpcoming, setShowUpcoming] = useState(false);

  // Template detail: kaya list ma thi khulyu ane kaya index par chhe
  const [detailList, setDetailList] = useState<Template[]>([]);
  const [detailIndex, setDetailIndex] = useState(0);
  const [detailFromInspiring, setDetailFromInspiring] = useState(false);

  // View All section state
  const [selectedCategory, setSelectedCategory] = useState<SectionKey | null>(
    null,
  );
  const [selectedFestival, setSelectedFestival] = useState<Festival | null>(
    null,
  );
  // Business section na badha templates View All ma batave
  const [showBusinessCategory, setShowBusinessCategory] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  // Inspiration sub-category, media filter & pagination
  const [inspirationSubCategory, setInspirationSubCategory] = useState<
    InspirationFilterCategory
  >('All');
  const [inspirationMediaFilter, setInspirationMediaFilter] =
    useState<InspiringMediaFilter>('all');
  const [homeInspirationCategory, setHomeInspirationCategory] = useState<
    InspirationFilterCategory
  >('All');
  const [homeInspirationMedia, setHomeInspirationMedia] =
    useState<InspiringMediaFilter>('all');
  const [categoryPage, setCategoryPage] = useState(1);

  const bannerRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const slideIndexRef = useRef(0);
  const mountedRef = useRef(true);
  const loadedLanguageRef = useRef<AppLanguage | null>(null);

  // Screen mount vakhte ni tarikh (festival calculation mate)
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

      if (!mountedRef.current) {
        return;
      }

      if (templatesRes.status === 'fulfilled' && Array.isArray(templatesRes.value)) {
        setTemplates(templatesRes.value);
        setTemplateLoadError('');
      } else {
        const errReason =
          templatesRes.status === 'rejected' ? templatesRes.reason : null;
        console.warn('[Dashboard] Failed to fetch templates from backend:', errReason);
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

        // Debug: user object ma kaya keys chhe te Metro logs ma jojo
        if (__DEV__) {
          console.log('[Dashboard] profile keys:', Object.keys(user ?? {}));
          console.log('[Dashboard] businessCategory raw:', user?.businessCategory);
        }

        if (mounted && user?.name) {
          setProfileName(user.name);
        }

        if (mounted) {
          setBusinessCategory(extractBusinessCategory(user));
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

  // ==============================
  // AUTO BANNER SLIDER
  // ==============================

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (slideIndexRef.current + 1) % SLIDES.length;

      slideIndexRef.current = next;
      setActiveSlide(next);

      bannerRef.current?.scrollToIndex({
        index: next,
        animated: true,
      });
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  // ==============================
  // NAVIGATION FUNCTIONS
  // ==============================

  const openProfile = () => {
    navigation.navigate('Profile' as never);
  };

  const openCreate = (type: ToolType = 'photo') => {
    setActiveTemplate(null);
    setCreateType(type);
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(false);
  };

  // Template par click: detail page khule, list ma aa template ni position set thay
  const openTemplate = (
    template: Template,
    list: Template[] = [template],
    fromInspiring = false,
  ) => {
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

  // Use Template: detail band karo ane CreateScreen khulo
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
    setCategoryPage(1);
    setShowBusinessCategory(false);
    setSelectedFestival(festival ?? null);
    setSelectedCategory(category);
  };

  const openBusinessCategory = () => {
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setCategoryPage(1);
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(true);
  };

  const closeCategory = () => {
    setSelectedCategory(null);
    setSelectedFestival(null);
    setShowBusinessCategory(false);
    setCategorySearch('');
    setInspirationSubCategory('All');
    setInspirationMediaFilter('all');
    setCategoryPage(1);
  };

  // ==============================
  // SEARCH
  // ==============================

  const searchTerm = query.trim().toLowerCase();

  const searchedTemplates = useMemo(
    () =>
      templates.filter(
        (template: Template) =>
          !searchTerm || getTemplateSearchText(template).includes(searchTerm),
      ),
    [templates, searchTerm],
  );

  // ==============================
  // DATA
  // ==============================

  const todayFestival: Festival | null = useMemo(
    () =>
      selectTodayFestivalFromUpcoming(
        allUpcomingFestivals,
        todayCalendarEvents,
        now,
      ),
    [allUpcomingFestivals, todayCalendarEvents, now],
  );

  // Dashboard par hamesha fakt nearest 3 unique upcoming festivals j batavvana.
  // Full festival list allUpcomingFestivals ma rahe chhe, etle Upcoming Posts page par asar nahi pade.
  const upcomingFestivals: Festival[] = useMemo(
    () =>
      selectNextUniqueUpcomingFestivals(
        allUpcomingFestivals,
        HOME_UPCOMING_EVENT_LIMIT,
        now,
      ).slice(0, HOME_UPCOMING_EVENT_LIMIT),
    [allUpcomingFestivals, now],
  );

  // Today's Post: fakt aaj na festival na templates. Festival na hoy to kai pan nahi batave.
  const todayTemplates: Template[] = useMemo(() => {
    if (!todayFestival) {
      return [];
    }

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

  // Business templates:
  // 1) profile ni business category sathi match thata templates
  // 2) category na malti hoy to 'business' category na templates (fallback)
  const businessCategoryTemplates: Template[] = useMemo(() => {
    const term = normalizeCategoryText(businessCategory);

    if (term) {
      const matched = searchedTemplates.filter(template => {
        const category = normalizeCategoryText(template.category);
        return (
          category === term || getTemplateSearchText(template).includes(term)
        );
      });
      if (matched.length > 0) {
        return matched;
      }
    }

    return searchedTemplates.filter(
      template => normalizeCategoryText(template.category) === 'business',
    );
  }, [businessCategory, searchedTemplates]);

  // Business section ni heading: category nu naam, na male to "Business"
  const businessTitle = businessCategory || BUSINESS_FALLBACK_TITLE;

  // Inspiration pool: section key + sub-category matched templates (e.g. Good Morning, Devotional, Motivation, etc.)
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

  // Post & Templates section: image ane video bane, tabs vagar ek j grid ma
  const inspirationTemplates: Template[] = useMemo(
    () =>
      inspirationPool.filter(
        template =>
          hasRenderableTemplateBackground(template) || isVideoTemplate(template),
      ),
    [inspirationPool],
  );

  // View All data: business selected hoy to ene j, nahi to section mujab
  const allSelectedTemplates: Template[] = useMemo(() => {
    if (showBusinessCategory) {
      return businessCategoryTemplates;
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
          !selectedFestival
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
        const term = categorySearch.trim().toLowerCase();
        return !term || getTemplateSearchText(template).includes(term);
      }),
    [
      allSelectedTemplates,
      selectedCategory,
      showBusinessCategory,
      selectedFestival,
      inspirationSubCategory,
      inspirationMediaFilter,
      categorySearch,
    ],
  );

  const pagedCategoryTemplates = useMemo(
    () => filteredCategoryTemplates.slice(0, categoryPage * FILTER_PAGE_SIZE),
    [filteredCategoryTemplates, categoryPage],
  );

  // ==============================
  // TEMPLATE CARD
  // ==============================

  const renderTemplateCard = (template: Template, list: Template[]) => {
    const remoteUri = getRemoteImageUri(template.background);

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
          {remoteUri ? (
            <FastImage
              source={{
                uri: remoteUri,
                priority: 'normal',
                cache: 'immutable',
              }}
              style={styles.templateImage}
              objectFit="cover"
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

        <Text style={styles.templateName} numberOfLines={1}>
          {template.title}
        </Text>
      </Pressable>
    );
  };

  const renderTemplateGrid = (data: Template[]) => (
    <View style={styles.templateGrid}>
      {data.map(item => renderTemplateCard(item, data))}
    </View>
  );

  // ==============================
  // POST & TEMPLATES TILE
  // Upar na templates jevi j look; video file hoy ane poster na hoy tyare dark placeholder
  // ==============================

  const renderInspirationTile = (template: Template, list: Template[]) => {
    const remoteUri = getRemoteImageUri(template.background);
    const isVideoFile = remoteUri !== null && VIDEO_EXTENSION_REGEX.test(remoteUri);
    const posterUri = remoteUri && !isVideoFile ? remoteUri : null;

    const isVideoItem = isVideoFile || template.mediaType === 'video';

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
            />
          ) : template.background && typeof template.background === 'number' ? (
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

        <Text style={styles.templateName} numberOfLines={1}>
          {template.title}
        </Text>
      </Pressable>
    );
  };

  // ==============================
  // TODAY'S POST CARD
  // ==============================

  const renderTodayTemplateCard = (template: Template) => {
    const remoteUri = getRemoteImageUri(template.background);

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

        <Text style={styles.todayName} numberOfLines={1}>
          {template.title}
        </Text>
      </Pressable>
    );
  };

  // ==============================
  // SECTION SHELL (heading + optional View All)
  // ==============================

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
          <Text style={styles.sectionTitle}>{title}</Text>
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

  // ==============================
  // UPCOMING POSTS PAGE
  // ==============================

  if (showUpcoming) {
    return (
      <UpcomingScreen
        onBack={() => setShowUpcoming(false)}
        onPostPress={(festivalName) => {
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

  // ==============================
  // TEMPLATE DETAIL PAGE
  // ==============================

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

  // ==============================
  // CREATE SCREEN
  // ==============================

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

  // ==============================
  // VIEW ALL SCREEN
  // ==============================

  if (selectedCategory !== null || showBusinessCategory) {
    const info = showBusinessCategory
      ? {
        title: businessTitle,
        emoji: BUSINESS_EMOJI,
        pageTitle: `${BUSINESS_EMOJI} All ${businessTitle} Templates`,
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
        {/* Header */}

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

            <Text style={styles.categoryCount}>
              {filteredCategoryTemplates.length} templates
            </Text>
          </View>
        </View>

        {/* Search */}

        <View style={[styles.search, styles.categorySearch]}>
          <Icon name="search-outline" size={20} color={colors.subText} />

          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${info.title.toLowerCase()}...`}
            placeholderTextColor={colors.subText}
            value={categorySearch}
            onChangeText={val => {
              setCategorySearch(val);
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
          !selectedFestival && (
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

        {/* Templates */}

        <ScrollView
          style={styles.flexOne}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.categoryContent}
          keyboardShouldPersistTaps="handled"
        >
          {pagedCategoryTemplates.length > 0 ? (
            <>
              {selectedCategory === INSPIRATION_CATEGORY &&
              !showBusinessCategory &&
              !selectedFestival ? (
                <View style={styles.templateGrid}>
                  {pagedCategoryTemplates.map(item =>
                    renderInspirationTile(item, filteredCategoryTemplates),
                  )}
                </View>
              ) : (
                renderTemplateGrid(pagedCategoryTemplates)
              )}

              {pagedCategoryTemplates.length <
                filteredCategoryTemplates.length && (
                <View style={styles.loadMoreRow}>
                  <Pressable
                    style={styles.stateButton}
                    onPress={() => setCategoryPage(prev => prev + 1)}
                    accessibilityRole="button"
                    accessibilityLabel="Load more templates"
                  >
                    <Text style={styles.stateButtonText}>
                      Load More ({pagedCategoryTemplates.length} /{' '}
                      {filteredCategoryTemplates.length})
                    </Text>
                  </Pressable>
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

  // ==============================
  // MAIN DASHBOARD
  // ==============================

  const homeFilteredInspiration = inspirationTemplates.filter(item => {
    if (!matchesInspirationFilterCategory(item, homeInspirationCategory)) {
      return false;
    }
    const videoItem = isVideoTemplate(item);
    if (homeInspirationMedia === 'image' && videoItem) return false;
    if (homeInspirationMedia === 'video' && !videoItem) return false;
    return true;
  });
  const inspirationShown = homeFilteredInspiration.slice(0, HOME_SECTION_LIMIT);

  return (
    <View style={styles.screen}>
      {/* FIXED HEADER */}

      <View style={styles.fixedHeader}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image
              source={BRAND_LOGO}
              style={styles.brandLogo}
              resizeMode="contain"
              fadeDuration={0}
              onError={event => {
                console.warn(
                  '[Dashboard] Logo failed to load. Check src/Image/iiqt.png:',
                  event.nativeEvent.error,
                );
              }}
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

        {/* MAIN SEARCH */}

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

        {/* CREATE OPTIONS */}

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

      {/* SCROLLABLE DASHBOARD */}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* BANNER CAROUSEL */}

        <FlatList
          ref={bannerRef}
          data={SLIDES}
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
              Math.min(index, SLIDES.length - 1),
            );

            slideIndexRef.current = safeIndex;
            setActiveSlide(safeIndex);
          }}
          renderItem={({ item }) => (
            <View style={styles.banner}>
              <Image
                source={{ uri: item.image }}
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
            </View>
          )}
        />

        {/* BANNER DOTS */}

        {!searchTerm && (
          <View style={styles.dots}>
            {SLIDES.map((slide, index) => (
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

        {/* TODAY'S POST — fakt aaj na festival na templates */}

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
                    : 'today no festival.')}
            </Text>
          )}
        </View>

        {/* UPCOMING FESTIVALS — next 3 unique festivals, sorted nearest date first */}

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

        {/* BUSINESS — profile ni category nu naam, na male to "Business" */}

        {renderSectionShell(
          `business-${businessTitle}`,
          businessTitle,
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
                  : 'No business templates yet.'}
            </Text>
          ),
        )}

        {/* INSPIRING POSTERS & VIDEOS — category + poster/video filters */}

        {renderSectionShell(
          'post-and-templates',
          INSPIRATION_TITLE,
          INSPIRATION_EMOJI,
          () => {
            openCategory(INSPIRATION_CATEGORY);
            setInspirationSubCategory(homeInspirationCategory);
            setInspirationMediaFilter(homeInspirationMedia);
          },
          <>
            <View style={styles.mediaFilterRow}>
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'image', label: 'Posters' },
                  { key: 'video', label: 'Videos' },
                ] as const
              ).map(tab => {
                const active = homeInspirationMedia === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setHomeInspirationMedia(tab.key)}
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
              style={[styles.filterScroll, styles.todayListContainer]}
              contentContainerStyle={styles.todayListContent}
            >
              {ALL_INSPIRATION_FILTER_CATEGORIES.map(subCat => {
                const active = homeInspirationCategory === subCat;
                return (
                  <Pressable
                    key={subCat}
                    onPress={() => setHomeInspirationCategory(subCat)}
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
                      {subCat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {inspirationShown.length > 0 ? (
              <View style={styles.templateGrid}>
                {inspirationShown.map(item =>
                  renderInspirationTile(item, homeFilteredInspiration),
                )}
              </View>
            ) : (
              <Text style={styles.emptyText}>
                {templatesLoading
                  ? 'Loading inspiring posters & videos...'
                  : 'No inspiring templates match this filter yet.'}
              </Text>
            )}
          </>,
        )}
      </ScrollView>
    </View>
  );
}