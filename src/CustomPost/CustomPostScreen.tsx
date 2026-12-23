import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  FlatList,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';

import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavigation } from '@react-navigation/native';
import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { verifyBusinessAccount } from '../utils/businessGate';

import CreateScreen, { type ToolType } from '../Home/CreateScreen';
import TemplateDetailScreen from '../Home/TemplateDetailScreen';
import { type Template } from '../Home/templates';
import { fetchAllDynamicTemplates } from '../Home/templateApi';
import {
  FESTIVAL_CALENDAR,
  getFestivalTemplates,
  type Festival,
} from '../Home/festivals';

const PURPLE = '#7C3AED';
const VIDEO_EXTENSION_REGEX = /\.(mp4|mov|m4v|webm)(\?|#|$)/i;

type SegmentKey = 'business' | 'personalize';

type CategoryDef = {
  key: string;
  title: string;
  icon: string;
  tint: string;
  iconColor: string;
  toolType: ToolType;
  keywords: string[];
};

const BUSINESS_CATEGORIES: CategoryDef[] = [
  {
    key: 'winter_sale',
    title: 'Winter Sale',
    icon: 'snow-outline',
    tint: '#E0F2FE',
    iconColor: '#0284C7',
    toolType: 'photo',
    keywords: ['winter sale', 'winter offer', 'winter collection'],
  },
  {
    key: 'weekend_offers',
    title: 'Week End Offers',
    icon: 'sparkles-outline',
    tint: '#DBEAFE',
    iconColor: '#2563EB',
    toolType: 'photo',
    keywords: ['weekend offer', 'weekend offers', 'week end offer', 'weekend sale'],
  },
  {
    key: 'product_offers',
    title: 'Product Offers Poster',
    icon: 'pricetag-outline',
    tint: '#F1F5F9',
    iconColor: '#334155',
    toolType: 'photo',
    keywords: ['product offer', 'product offers', 'product sale'],
  },
  {
    key: 'offers',
    title: 'Offers',
    icon: 'gift-outline',
    tint: '#FEF3C7',
    iconColor: '#D97706',
    toolType: 'photo',
    keywords: [
      'special offer',
      'mega offer',
      'big offer',
      'discount offer',
      'offers',
      'offer',
      'mega sale',
      'flash sale',
      'clearance sale',
      'discount',
      'cashback',
    ],
  },
  {
    key: 'payment_thanks',
    title: 'Payment Thanks',
    icon: 'checkmark-circle-outline',
    tint: '#DCFCE7',
    iconColor: '#16A34A',
    toolType: 'photo',
    keywords: ['payment thanks', 'thanks for payment', 'payment received'],
  },
  {
    key: 'payment_due',
    title: 'Payment Due',
    icon: 'receipt-outline',
    tint: '#FEE2E2',
    iconColor: '#DC2626',
    toolType: 'photo',
    keywords: ['payment due', 'payment reminder', 'timely settlement'],
  },
  {
    key: 'collage_maker',
    title: 'Collage Maker',
    icon: 'grid-outline',
    tint: '#FCE7F3',
    iconColor: '#DB2777',
    toolType: 'photo',
    keywords: ['collage maker', 'photo collage', 'collage'],
  },
  {
    key: 'opening_soon',
    title: 'Opening Soon',
    icon: 'storefront-outline',
    tint: '#FEF9C3',
    iconColor: '#CA8A04',
    toolType: 'photo',
    keywords: ['opening soon', 'opening shortly', 'reopening soon'],
  },
  {
    key: 'shop_announcement',
    title: 'Shop Announcement',
    icon: 'megaphone-outline',
    tint: '#E0E7FF',
    iconColor: '#4338CA',
    toolType: 'photo',
    keywords: ['shop announcement', 'store announcement', 'important announcement'],
  },
  {
    key: 'grand_opening',
    title: 'Grand Opening (Invitation Card)',
    icon: 'ribbon-outline',
    tint: '#FFE4E6',
    iconColor: '#BE123C',
    toolType: 'photo',
    keywords: ['grand opening', 'inauguration', 'now open', 'opening ceremony'],
  },
  {
    key: 'opening_hours',
    title: 'Opening Hours',
    icon: 'time-outline',
    tint: '#FFEDD5',
    iconColor: '#EA580C',
    toolType: 'photo',
    keywords: ['opening hours', 'business hours', 'recess time', 'shop timing'],
  },
  {
    key: 'products',
    title: 'Products',
    icon: 'cube-outline',
    tint: '#FEF3C7',
    iconColor: '#B45309',
    toolType: 'photo',
    keywords: ['our products', 'new products', 'product catalog', 'products'],
  },
  {
    key: 'product_launching',
    title: 'Product Launching',
    icon: 'rocket-outline',
    tint: '#E0F2FE',
    iconColor: '#0369A1',
    toolType: 'photo',
    keywords: ['product launching', 'product launch', 'launching soon', 'new launch'],
  },
  {
    key: 'out_of_stock',
    title: 'Out Of Stock',
    icon: 'alert-circle-outline',
    tint: '#FEE2E2',
    iconColor: '#B91C1C',
    toolType: 'photo',
    keywords: ['out of stock', 'sold out'],
  },
  {
    key: 'new_arrival',
    title: 'New Arrival',
    icon: 'sparkles',
    tint: '#FEF9C3',
    iconColor: '#A16207',
    toolType: 'photo',
    keywords: ['new arrival', 'new arrivals', 'fresh arrival', 'just arrived'],
  },
  {
    key: 'offer_story',
    title: 'Offer Template - Story Size',
    icon: 'phone-portrait-outline',
    tint: '#D1FAE5',
    iconColor: '#047857',
    toolType: 'photo',
    keywords: ['offer story', 'story size offer', 'offer status'],
  },
  {
    key: 'coming_soon',
    title: 'Coming Soon',
    icon: 'hourglass-outline',
    tint: '#EDE9FE',
    iconColor: '#6D28D9',
    toolType: 'photo',
    keywords: ['coming soon', 'comming soon', 'stay tuned'],
  },
  {
    key: 'old_new_product',
    title: 'Old & New Product',
    icon: 'swap-horizontal-outline',
    tint: '#CCFBF1',
    iconColor: '#0F766E',
    toolType: 'photo',
    keywords: ['old and new', 'old & new', 'exchange offer'],
  },
  {
    key: 'todays_rate',
    title: "Today's Rate",
    icon: 'trending-up-outline',
    tint: '#FEF3C7',
    iconColor: '#B45309',
    toolType: 'photo',
    keywords: ['today rate', 'todays rate', 'daily rate', 'gold rate', 'rate card'],
  },
  {
    key: 'coupon_code',
    title: 'Coupon Code',
    icon: 'ticket-outline',
    tint: '#E0E7FF',
    iconColor: '#4F46E5',
    toolType: 'photo',
    keywords: ['coupon code', 'promo code', 'discount coupon', 'voucher code'],
  },
  {
    key: 'price_hike',
    title: 'Price Hike',
    icon: 'stats-chart-outline',
    tint: '#FEE2E2',
    iconColor: '#DC2626',
    toolType: 'photo',
    keywords: ['price hike', 'price increase', 'rate hike'],
  },
  {
    key: 'invoice',
    title: 'Invoice',
    icon: 'document-text-outline',
    tint: '#F3F4F6',
    iconColor: '#1F2937',
    toolType: 'photo',
    keywords: ['invoice template', 'tax invoice', 'invoice'],
  },
  {
    key: 'happy_customer',
    title: 'Happy Customer',
    icon: 'happy-outline',
    tint: '#FEF9C3',
    iconColor: '#CA8A04',
    toolType: 'photo',
    keywords: ['happy customer', 'satisfied customer'],
  },
  {
    key: 'client_review',
    title: "Client's Review",
    icon: 'star-outline',
    tint: '#E0F2FE',
    iconColor: '#0284C7',
    toolType: 'photo',
    keywords: ['client review', 'customer review', 'client feedback', 'testimonial'],
  },
  {
    key: 'welcome_employee',
    title: 'Welcome Employee',
    icon: 'person-add-outline',
    tint: '#DCFCE7',
    iconColor: '#15803D',
    toolType: 'photo',
    keywords: ['welcome employee', 'welcome to the team', 'new joiner'],
  },
  {
    key: 'employee_month',
    title: 'Employee Of The Month',
    icon: 'trophy-outline',
    tint: '#DBEAFE',
    iconColor: '#1D4ED8',
    toolType: 'photo',
    keywords: ['employee of the month', 'star performer'],
  },
  {
    key: 'happy_farewell',
    title: 'Happy Farewell',
    icon: 'hand-left-outline',
    tint: '#ECFCCB',
    iconColor: '#4D7C0F',
    toolType: 'photo',
    keywords: ['happy farewell', 'farewell'],
  },
  {
    key: 'happy_retirement',
    title: 'Happy Retirement',
    icon: 'medal-outline',
    tint: '#E0F2FE',
    iconColor: '#0369A1',
    toolType: 'photo',
    keywords: ['happy retirement', 'retirement'],
  },
  {
    key: 'we_are_hiring',
    title: 'We Are Hiring',
    icon: 'briefcase-outline',
    tint: '#FFEDD5',
    iconColor: '#C2410C',
    toolType: 'photo',
    keywords: [
      'we are hiring',
      'hiring',
      'job vacancy',
      'vacancy',
      'recruitment',
      'jobs poster',
      'join our team',
    ],
  },
  {
    key: 'corporate_meeting',
    title: 'Corporate Meeting',
    icon: 'people-outline',
    tint: '#DBEAFE',
    iconColor: '#1E40AF',
    toolType: 'photo',
    keywords: ['corporate meeting', 'business meeting', 'board meeting'],
  },
  {
    key: 'webinar',
    title: 'Webinar',
    icon: 'laptop-outline',
    tint: '#E0E7FF',
    iconColor: '#4338CA',
    toolType: 'photo',
    keywords: ['webinar', 'online workshop', 'live session'],
  },
  {
    key: 'exhibition',
    title: 'Exhibition',
    icon: 'business-outline',
    tint: '#FCE7F3',
    iconColor: '#9D174D',
    toolType: 'photo',
    keywords: ['exhibition', 'trade fair', 'expo'],
  },
  {
    key: 'blood_donation',
    title: 'Blood Donation',
    icon: 'water-outline',
    tint: '#FEE2E2',
    iconColor: '#B91C1C',
    toolType: 'photo',
    keywords: ['blood donation', 'blood camp', 'donate blood'],
  },
  {
    key: 'we_have_moved',
    title: 'We Have Moved',
    icon: 'location-outline',
    tint: '#E0F2FE',
    iconColor: '#0284C7',
    toolType: 'photo',
    keywords: ['we have moved', 'new location', 'relocated'],
  },
  {
    key: 'before_after',
    title: 'Before After',
    icon: 'contrast-outline',
    tint: '#FFEDD5',
    iconColor: '#EA580C',
    toolType: 'photo',
    keywords: ['before after', 'before and after'],
  },
  {
    key: 'best_of_luck',
    title: 'Best Of Luck',
    icon: 'thumbs-up-outline',
    tint: '#E0F2FE',
    iconColor: '#0369A1',
    toolType: 'photo',
    keywords: ['best of luck', 'good luck', 'all the best'],
  },
  {
    key: 'election_winner',
    title: 'Election Winner Wishes',
    icon: 'flag-outline',
    tint: '#FEF3C7',
    iconColor: '#B45309',
    toolType: 'photo',
    keywords: ['election winner', 'election', 'winner wishes'],
  },
];

const VIDEO_CATEGORIES: CategoryDef[] = [
  {
    key: 'video_christmas_offer',
    title: 'Festive Big Sale',
    icon: 'videocam-outline',
    tint: '#DCFCE7',
    iconColor: '#15803D',
    toolType: 'video',
    keywords: ['christmas offer', 'festive sale', 'big sale'],
  },
  {
    key: 'video_offers',
    title: 'Offers Videos',
    icon: 'pricetags-outline',
    tint: '#FCE7F3',
    iconColor: '#BE185D',
    toolType: 'video',
    keywords: ['hot sale', 'offer video', 'offers video', 'discount video'],
  },
  {
    key: 'video_grand_opening',
    title: 'Grand Opening',
    icon: 'sparkles-outline',
    tint: '#FEE2E2',
    iconColor: '#B91C1C',
    toolType: 'video',
    keywords: ['grand opening', 'inauguration'],
  },
];

const PERSONALIZE_CUSTOM_DESIGNS: CategoryDef[] = [
  {
    key: 'p_congrats',
    title: 'Congratulations',
    icon: 'ribbon-outline',
    tint: '#DBEAFE',
    iconColor: '#1D4ED8',
    toolType: 'photo',
    keywords: ['congratulations', 'congrats'],
  },
  {
    key: 'p_thank_you',
    title: 'Thank you',
    icon: 'heart-outline',
    tint: '#E0F2FE',
    iconColor: '#0284C7',
    toolType: 'photo',
    keywords: ['thank you', 'thanks'],
  },
  {
    key: 'p_achievement',
    title: 'Achievement',
    icon: 'trophy-outline',
    tint: '#EDE9FE',
    iconColor: '#6D28D9',
    toolType: 'photo',
    keywords: ['achievement', 'best award', 'milestone'],
  },
  {
    key: 'p_anniversary',
    title: 'Business Anniversary',
    icon: 'calendar-outline',
    tint: '#FEF3C7',
    iconColor: '#B45309',
    toolType: 'photo',
    keywords: ['business anniversary', 'work anniversary', 'anniversary'],
  },
  {
    key: 'p_birthday',
    title: 'Birthday Wishes',
    icon: 'balloon-outline',
    tint: '#FCE7F3',
    iconColor: '#DB2777',
    toolType: 'photo',
    keywords: ['happy birthday', 'birthday wishes', 'birthday'],
  },
  {
    key: 'p_invitation',
    title: 'Invitation Card',
    icon: 'mail-open-outline',
    tint: '#FFEDD5',
    iconColor: '#C2410C',
    toolType: 'photo',
    keywords: ['invitation card', 'invitation', 'invite'],
  },
  {
    key: 'p_good_morning',
    title: 'Good Morning',
    icon: 'sunny-outline',
    tint: '#FEF9C3',
    iconColor: '#CA8A04',
    toolType: 'photo',
    keywords: ['good morning', 'suprabhat'],
  },
  {
    key: 'p_devotional',
    title: 'Devotional',
    icon: 'flower-outline',
    tint: '#FFE4E6',
    iconColor: '#BE123C',
    toolType: 'photo',
    keywords: ['devotional', 'bhakti', 'spiritual', 'temple'],
  },
];

const PERSONALIZE_SHELF_SECTIONS: (CategoryDef & {
  cardShape: 'wide' | 'portrait' | 'square';
})[] = [
    {
      key: 'icard',
      title: 'iCard',
      icon: 'id-card-outline',
      tint: '#DBEAFE',
      iconColor: '#1D4ED8',
      toolType: 'card',
      cardShape: 'wide',
      keywords: [
        'icard',
        'i card',
        'id card',
        'identity card',
        'membership card',
        'employee card',
        'student card',
      ],
    },
    {
      key: 'business_card',
      title: 'Business Card',
      icon: 'card-outline',
      tint: '#FCE7F3',
      iconColor: '#DB2777',
      toolType: 'card',
      cardShape: 'wide',
      keywords: [
        'business card',
        'visiting card',
        'digital card',
        'vcard',
        'contact card',
      ],
    },
    {
      key: 'letterhead',
      title: 'Letterhead',
      icon: 'document-outline',
      tint: '#E0F2FE',
      iconColor: '#0369A1',
      toolType: 'photo',
      cardShape: 'portrait',
      keywords: ['letterhead', 'letter head', 'company pad'],
    },
    {
      key: 'certificate',
      title: 'Certificate',
      icon: 'ribbon-outline',
      tint: '#FEF3C7',
      iconColor: '#B45309',
      toolType: 'photo',
      cardShape: 'wide',
      keywords: ['certificate', 'certification', 'diploma', 'award certificate'],
    },
    {
      key: 'logo',
      title: 'Logo',
      icon: 'shapes-outline',
      tint: '#EDE9FE',
      iconColor: '#6D28D9',
      toolType: 'logo',
      cardShape: 'square',
      keywords: ['logo template', 'business logo', 'brand logo', 'logo'],
    },
  ];

const EXCLUDE_FROM_BUSINESS_KEYWORDS = [
  'festival',
  'festivals',
  'diwali',
  'deepavali',
  'holi',
  'navratri',
  'dussehra',
  'ganesh',
  'janmashtami',
  'eid',
  'ramadan',
  'christmas',
  'rakhi',
  'raksha bandhan',
  'uttarayan',
  'sankranti',
  'shivratri',
  'hanuman',
  'ram navami',
  'jayanti',
  'punyatithi',
  'devotional',
  'bhakti',
  'good morning',
  'good night',
  'suvichar',
  'independence day',
  'republic day',
  'valentine',
  'new year',
  'dhanteras',
  'bhai dooj',
  'chhath',
  'pongal',
  'onam',
  'lohri',
  'baisakhi',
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

function getSearchableText(template: Template): string {
  const uri = getRemoteImageUri(template.background) ?? '';
  const filename = uri
    ? decodeURIComponent(uri.split('/').pop()?.split('?')[0] ?? '').replace(
      /\.[a-z0-9]+$/i,
      '',
    )
    : '';
  return [
    template.title,
    template.category,
    template.subCategory,
    ...(template.tags ?? []),
    filename,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasWordPhrase(text: string, phrase: string): boolean {
  const clean = phrase.trim().toLowerCase();
  if (!clean) return false;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

function isVideoTemplate(template: Template): boolean {
  const raw = template as unknown as { mediaType?: unknown; type?: unknown };
  if (raw.mediaType === 'video' || raw.type === 'video') {
    return true;
  }
  const uri = getRemoteImageUri(template.background);
  return uri !== null && VIDEO_EXTENSION_REGEX.test(uri);
}

function hasRenderableMedia(template: Template): boolean {
  const bg = template?.background;
  return (
    typeof bg === 'number' ||
    getRemoteImageUri(bg) !== null ||
    isVideoTemplate(template)
  );
}

function isFestivalOrDevotionalTemplate(template: Template): boolean {
  const cat = String(template.category ?? '').trim().toLowerCase();
  if (
    cat === 'festival' ||
    cat === 'festivals' ||
    cat === 'devotional' ||
    cat === 'greeting' ||
    cat === 'greetings' ||
    cat === 'quotes'
  ) {
    return true;
  }
  const text = getSearchableText(template);
  if (EXCLUDE_FROM_BUSINESS_KEYWORDS.some(kw => hasWordPhrase(text, kw))) {
    return true;
  }
  return FESTIVAL_CALENDAR.some(f =>
    hasWordPhrase(text, f.name) ||
    (f.keywords ?? []).some(kw => kw.length > 3 && hasWordPhrase(text, kw)),
  );
}

function matchTemplatesForCategory(
  def: CategoryDef,
  templates: Template[],
  excludeFestivals = true,
): Template[] {
  return templates.filter(t => {
    if (excludeFestivals && isFestivalOrDevotionalTemplate(t)) {
      return false;
    }
    const text = getSearchableText(t);
    return def.keywords.some(kw => hasWordPhrase(text, kw));
  });
}

export default function CustomPostScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const catGap = 10;
  const sidePad = 16;
  const catCardWidth = Math.floor((screenWidth - sidePad * 2 - catGap * 3) / 4);
  const threeColWidth = Math.floor((screenWidth - sidePad * 2 - catGap * 2) / 3);

  const styles = useMemo(
    () => createStyles(colors, insets.top, catCardWidth, threeColWidth),
    [colors, insets.top, catCardWidth, threeColWidth],
  );

  const [segment, setSegment] = useState<SegmentKey>('business');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryDef | null>(
    null,
  );
  const [selectedFestival, setSelectedFestival] = useState<Festival | null>(
    null,
  );
  const [showAllFestivals, setShowAllFestivals] = useState(false);

  const [allTemplates, setAllTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedTemplateIds, setFailedTemplateIds] = useState<
    Record<string, boolean>
  >({});
  const [templateLoadError, setTemplateLoadError] = useState('');

  const [createType, setCreateType] = useState<ToolType | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);

  const [detailList, setDetailList] = useState<Template[]>([]);
  const [detailIndex, setDetailIndex] = useState(0);
  const [detailToolType, setDetailToolType] = useState<ToolType>('photo');

  const markTemplateFailed = useCallback((id: string) => {
    setFailedTemplateIds(prev => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    fetchAllDynamicTemplates({ language: 'en' })
      .then(templates => {
        if (!mounted) return;
        setAllTemplates(Array.isArray(templates) ? templates : []);
        setTemplateLoadError(
          templates.length === 0
            ? 'No templates are available from the backend.'
            : '',
        );
      })
      .catch(err => {
        console.warn(
          '[CustomPostScreen] Failed to fetch templates from backend:',
          err,
        );
        if (mounted) {
          setAllTemplates([]);
          setTemplateLoadError(
            'Unable to load templates from the backend. Check your internet connection and server.',
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const searchTerm = query.trim().toLowerCase();

  const validTemplates = useMemo(
    () =>
      allTemplates.filter(
        t => !failedTemplateIds[t.id] && hasRenderableMedia(t),
      ),
    [allTemplates, failedTemplateIds],
  );

  const videoTemplates = useMemo(
    () => validTemplates.filter(t => isVideoTemplate(t)),
    [validTemplates],
  );

  // Strictly matched business templates only (no festival/devotional/random templates)
  const strictBusinessTemplates = useMemo(() => {
    const byId = new Map<string, Template>();
    BUSINESS_CATEGORIES.forEach(cat => {
      matchTemplatesForCategory(cat, validTemplates, true).forEach(t => {
        if (!byId.has(t.id)) {
          byId.set(t.id, t);
        }
      });
    });
    return Array.from(byId.values());
  }, [validTemplates]);

  const festivalCards = useMemo(
    () =>
      FESTIVAL_CALENDAR.map(festival => ({
        festival,
        templates: getFestivalTemplates(festival, validTemplates),
      })).filter(({ templates }) => templates.length > 0),
    [validTemplates],
  );

  const selectedFestivalTemplates = useMemo(() => {
    if (!selectedFestival) return [];
    return getFestivalTemplates(selectedFestival, validTemplates).filter(
      t => !searchTerm || getSearchableText(t).includes(searchTerm),
    );
  }, [selectedFestival, validTemplates, searchTerm]);

  const selectedCategoryTemplates = useMemo(() => {
    if (!selectedCategory) return [];
    const isVideoCat = selectedCategory.toolType === 'video';
    const isPersonalDesign = selectedCategory.key.startsWith('p_');
    const pool = isVideoCat ? videoTemplates : validTemplates;
    const matched = matchTemplatesForCategory(
      selectedCategory,
      pool,
      !isPersonalDesign && !isVideoCat,
    );
    if (!searchTerm) return matched;
    return matched.filter(t => getSearchableText(t).includes(searchTerm));
  }, [selectedCategory, validTemplates, videoTemplates, searchTerm]);

  const searchMatchingTemplates = useMemo(() => {
    if (!searchTerm) return [];
    const tokens = searchTerm.split(/\s+/).filter(Boolean);
    return validTemplates.filter(t => {
      const searchable = getSearchableText(t);
      return tokens.every(tok => searchable.includes(tok));
    });
  }, [validTemplates, searchTerm]);

  const searchMatchingCategories = useMemo(() => {
    if (!searchTerm) return [];
    const allCats = [
      ...BUSINESS_CATEGORIES,
      ...VIDEO_CATEGORIES,
      ...PERSONALIZE_CUSTOM_DESIGNS,
      ...PERSONALIZE_SHELF_SECTIONS,
    ];
    return allCats.filter(c =>
      [c.title, ...c.keywords].join(' ').toLowerCase().includes(searchTerm),
    );
  }, [searchTerm]);

  const openBlankCreate = async (tool: ToolType = 'photo') => {
    const allowed = await verifyBusinessAccount(navigation);
    if (!allowed) return;
    setActiveTemplate(null);
    setCreateType(tool);
  };

  const openTemplate = async (
    template: Template,
    list: Template[] = [template],
    preferredTool: ToolType = 'photo',
  ) => {
    const allowed = await verifyBusinessAccount(navigation);
    if (!allowed) return;

    const safeList = list.some(item => item.id === template.id)
      ? list
      : [template];

    setDetailToolType(preferredTool);
    setDetailList(safeList);
    setDetailIndex(safeList.findIndex(item => item.id === template.id));
  };

  const closeDetail = () => {
    setDetailList([]);
    setDetailIndex(0);
  };

  const startCreateWithTemplate = (template: Template) => {
    closeDetail();
    setActiveTemplate(template);
    setCreateType(
      template.mediaType === 'video' ? 'video' : detailToolType || 'photo',
    );
  };

  const activeDetail: Template | null = detailList[detailIndex] ?? null;

  if (activeDetail) {
    return (
      <TemplateDetailScreen
        template={activeDetail}
        allTemplates={allTemplates}
        onBack={closeDetail}
        onUse={startCreateWithTemplate}
        onOpenTemplate={(item, list) =>
          openTemplate(item, list, detailToolType)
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

  const renderThumbnailMedia = (
    template: Template | undefined,
    fallbackIcon: string,
    tint: string,
    iconColor: string,
    isVideo = false,
  ) => {
    const remoteUri = template ? getRemoteImageUri(template.background) : null;
    const hasLocalImage =
      template && typeof template.background === 'number';
    const isVideoFile =
      remoteUri !== null && VIDEO_EXTENSION_REGEX.test(remoteUri);
    const posterUri = remoteUri && !isVideoFile ? remoteUri : null;

    if (posterUri) {
      return (
        <>
          <Image
            source={{ uri: posterUri }}
            style={styles.fillImage}
            resizeMode="cover"
            onError={() => template && markTemplateFailed(template.id)}
          />
          {isVideo && (
            <View style={styles.videoCenterPlay}>
              <Icon name="play-circle" size={32} color="#FFFFFF" />
            </View>
          )}
        </>
      );
    }

    if (hasLocalImage && template) {
      return (
        <>
          <Image
            source={template.background}
            style={styles.fillImage}
            resizeMode="cover"
          />
          {isVideo && (
            <View style={styles.videoCenterPlay}>
              <Icon name="play-circle" size={32} color="#FFFFFF" />
            </View>
          )}
        </>
      );
    }

    return (
      <View style={[styles.catFallbackBox, { backgroundColor: tint }]}>
        <Icon name={fallbackIcon as any} size={28} color={iconColor} />
        {isVideo && (
          <View style={styles.videoCenterPlay}>
            <Icon name="play-circle" size={28} color={iconColor} />
          </View>
        )}
      </View>
    );
  };

  const renderTemplateGridCard = (
    item: Template,
    list: Template[],
    tool: ToolType = 'photo',
  ) => {
    const remoteUri = getRemoteImageUri(item.background);
    const hasLocalImage = typeof item.background === 'number';
    const isVideoFile =
      remoteUri !== null && VIDEO_EXTENSION_REGEX.test(remoteUri);
    const posterUri = remoteUri && !isVideoFile ? remoteUri : null;
    const videoItem = isVideoTemplate(item);

    return (
      <Pressable
        key={item.id}
        style={({ pressed }) => [
          styles.threeColCard,
          pressed && { opacity: 0.78 },
        ]}
        onPress={() => openTemplate(item, list, tool)}
        accessibilityRole="button"
      >
        <View style={styles.threeColImageBox}>
          {posterUri ? (
            <Image
              source={{ uri: posterUri }}
              style={styles.fillImage}
              resizeMode="cover"
              onError={() => markTemplateFailed(item.id)}
            />
          ) : hasLocalImage ? (
            <Image
              source={item.background}
              style={styles.fillImage}
              resizeMode="cover"
            />
          ) : videoItem ? (
            <View style={styles.videoPlaceholder}>
              <Icon name="play" size={26} color="#FFFFFF" />
            </View>
          ) : null}

          {videoItem && posterUri && (
            <View style={styles.videoCornerBadge}>
              <Icon name="play" size={12} color="#FFFFFF" />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  const renderCategoryTile = (cat: CategoryDef) => {
    const isPersonalDesign = cat.key.startsWith('p_');
    const matched = matchTemplatesForCategory(
      cat,
      validTemplates,
      !isPersonalDesign,
    );
    const preview = matched[0];
    return (
      <Pressable
        key={cat.key}
        style={({ pressed }) => [
          styles.catCard,
          pressed && { opacity: 0.78 },
        ]}
        onPress={() => {
          setSelectedCategory(cat);
          setQuery('');
        }}
        accessibilityRole="button"
        accessibilityLabel={cat.title}
      >
        <View style={styles.catImageBox}>
          {renderThumbnailMedia(preview, cat.icon, cat.tint, cat.iconColor)}
        </View>
        <Text style={styles.catLabel} numberOfLines={2}>
          {cat.title}
        </Text>
      </Pressable>
    );
  };

  const isSubView =
    selectedCategory !== null ||
    selectedFestival !== null ||
    showAllFestivals;

  return (
    <View style={styles.screen}>
      {/* FIXED HEADER & SEARCH */}
      <View style={styles.fixedTop}>
        {isSubView ? (
          <View style={styles.subHeader}>
            <Pressable
              style={styles.backBtn}
              onPress={() => {
                if (selectedFestival) {
                  setSelectedFestival(null);
                } else {
                  setSelectedCategory(null);
                  setShowAllFestivals(false);
                }
                setQuery('');
              }}
              accessibilityRole="button"
            >
              <Icon name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <Text style={styles.subHeaderTitle} numberOfLines={1}>
              {selectedFestival
                ? `${selectedFestival.emoji} ${selectedFestival.name}`
                : selectedCategory
                  ? selectedCategory.title
                  : 'Festivals'}
            </Text>
            {selectedCategory && (
              <Pressable
                style={styles.subCreateBtn}
                onPress={() => openBlankCreate(selectedCategory.toolType)}
              >
                <Icon name="add" size={16} color="#FFFFFF" />
                <Text style={styles.subCreateBtnText}>Create</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            <Text style={styles.headerTitle}>Custom Post</Text>

            <View style={styles.segmentWrap}>
              <Pressable
                style={[
                  styles.segmentBtn,
                  segment === 'business' && styles.segmentBtnActive,
                ]}
                onPress={() => setSegment('business')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    segment === 'business' && styles.segmentTextActive,
                  ]}
                >
                  Business
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.segmentBtn,
                  segment === 'personalize' && styles.segmentBtnActive,
                ]}
                onPress={() => setSegment('personalize')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    segment === 'personalize' && styles.segmentTextActive,
                  ]}
                >
                  Personalize
                </Text>
              </Pressable>
            </View>
          </>
        )}

        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search Your Content Here..."
            placeholderTextColor={colors.subText}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Icon name="close-circle" size={20} color={colors.subText} />
            </Pressable>
          ) : (
            <Icon name="search-outline" size={20} color={colors.subText} />
          )}
        </View>
      </View>

      {/* SCROLLABLE BODY */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={PURPLE} />
            <Text style={styles.centerText}>Loading templates...</Text>
          </View>
        ) : templateLoadError && allTemplates.length === 0 ? (
          <View style={styles.centerBox}>
            <Icon name="cloud-offline-outline" size={44} color={colors.subText} />
            <Text style={styles.centerText}>{templateLoadError}</Text>
          </View>
        ) : selectedFestival !== null ? (
          selectedFestivalTemplates.length === 0 ? (
            <View style={styles.centerBox}>
              <Icon name="images-outline" size={48} color={colors.subText} />
              <Text style={styles.centerText}>No templates found</Text>
            </View>
          ) : (
            <View style={styles.threeColGrid}>
              {selectedFestivalTemplates.map(t =>
                renderTemplateGridCard(t, selectedFestivalTemplates, 'photo'),
              )}
            </View>
          )
        ) : showAllFestivals ? (
          <View style={styles.threeColGrid}>
            {festivalCards
              .filter(
                ({ festival }) =>
                  !searchTerm ||
                  festival.name.toLowerCase().includes(searchTerm),
              )
              .map(({ festival, templates }) => (
                <Pressable
                  key={festival.key}
                  style={styles.threeColCard}
                  onPress={() => {
                    setSelectedFestival(festival);
                    setQuery('');
                  }}
                >
                  <View style={styles.threeColImageBox}>
                    {renderThumbnailMedia(
                      templates[0],
                      'calendar-outline',
                      '#EDE9FE',
                      PURPLE,
                    )}
                  </View>
                  <Text style={styles.catLabel} numberOfLines={1}>
                    {festival.emoji} {festival.name}
                  </Text>
                </Pressable>
              ))}
          </View>
        ) : selectedCategory !== null ? (
          selectedCategoryTemplates.length === 0 ? (
            <View style={styles.centerBox}>
              <Icon
                name={selectedCategory.icon as any}
                size={48}
                color={PURPLE}
              />
              <Text style={styles.centerText}>
                No {selectedCategory.title.toLowerCase()} templates uploaded yet.
              </Text>
              <Pressable
                style={styles.createBtnLarge}
                onPress={() => openBlankCreate(selectedCategory.toolType)}
              >
                <Icon name="add" size={18} color="#FFFFFF" />
                <Text style={styles.createBtnLargeText}>
                  Create {selectedCategory.title}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.threeColGrid}>
              {selectedCategoryTemplates.map(t =>
                renderTemplateGridCard(
                  t,
                  selectedCategoryTemplates,
                  selectedCategory.toolType,
                ),
              )}
            </View>
          )
        ) : searchTerm.length > 0 ? (
          searchMatchingCategories.length === 0 &&
            searchMatchingTemplates.length === 0 ? (
            <View style={styles.centerBox}>
              <Icon name="search-outline" size={48} color={colors.subText} />
              <Text style={styles.centerText}>
                No results found for "{query.trim()}"
              </Text>
            </View>
          ) : (
            <View style={styles.sectionGap}>
              {searchMatchingCategories.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.sectionHeading}>Categories</Text>
                  <View style={styles.catGrid}>
                    {searchMatchingCategories.map(renderCategoryTile)}
                  </View>
                </View>
              )}

              {searchMatchingTemplates.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.sectionHeading}>
                    Templates ({searchMatchingTemplates.length})
                  </Text>
                  <View style={styles.threeColGrid}>
                    {searchMatchingTemplates.map(t =>
                      renderTemplateGridCard(t, searchMatchingTemplates),
                    )}
                  </View>
                </View>
              )}
            </View>
          )
        ) : segment === 'business' ? (
          /* ================= BUSINESS SEGMENT ================= */
          <View style={styles.sectionGap}>
            {/* 1. Categories (4-Column Grid) */}
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Categories</Text>
              <View style={styles.catGrid}>
                {BUSINESS_CATEGORIES.map(renderCategoryTile)}
              </View>
            </View>

            {/* 2. Video Categories (Only strictly matched video templates, no random fallback) */}
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Video Categories</Text>
              <View style={styles.threeColGrid}>
                {VIDEO_CATEGORIES.map(vCat => {
                  const matched = matchTemplatesForCategory(
                    vCat,
                    videoTemplates,
                    false,
                  );
                  const preview = matched[0];
                  return (
                    <Pressable
                      key={vCat.key}
                      style={({ pressed }) => [
                        styles.videoCatCard,
                        pressed && { opacity: 0.78 },
                      ]}
                      onPress={() => {
                        setSelectedCategory(vCat);
                        setQuery('');
                      }}
                    >
                      <View style={styles.videoCatBox}>
                        {renderThumbnailMedia(
                          preview,
                          vCat.icon,
                          vCat.tint,
                          vCat.iconColor,
                          true,
                        )}
                      </View>
                      <Text style={styles.catLabel} numberOfLines={2}>
                        {vCat.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Only strictly matched Business Templates (never random/festival templates) */}
            {strictBusinessTemplates.length > 0 && (
              <View style={styles.block}>
                <Text style={styles.sectionHeading}>Business Templates</Text>
                <View style={styles.threeColGrid}>
                  {strictBusinessTemplates
                    .slice(0, 12)
                    .map(t => renderTemplateGridCard(t, strictBusinessTemplates))}
                </View>
              </View>
            )}
          </View>
        ) : (
          /* ================= PERSONALIZE SEGMENT ================= */
          <View style={styles.sectionGap}>
            {/* 1. Custom Designs (4-Column Grid) */}
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Custom Designs</Text>
              <View style={styles.catGrid}>
                {PERSONALIZE_CUSTOM_DESIGNS.map(renderCategoryTile)}
              </View>
            </View>

            {/* 2. iCard, Business Card, Letterhead, Certificate, Logo */}
            {PERSONALIZE_SHELF_SECTIONS.map(sec => {
              const matched = matchTemplatesForCategory(
                sec,
                validTemplates,
                true,
              );
              const cardStyle =
                sec.cardShape === 'portrait'
                  ? styles.shelfPortraitCard
                  : sec.cardShape === 'square'
                    ? styles.shelfSquareCard
                    : styles.shelfWideCard;

              return (
                <View key={sec.key} style={styles.block}>
                  <View style={styles.shelfHeader}>
                    <View style={styles.shelfTitleRow}>
                      <Text style={styles.sectionHeadingNoMargin}>
                        {sec.title}
                      </Text>
                      <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>New</Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => {
                        setSelectedCategory(sec);
                        setQuery('');
                      }}
                    >
                      <Text style={styles.viewAllText}>View All</Text>
                    </Pressable>
                  </View>

                  {matched.length > 0 ? (
                    <FlatList
                      horizontal
                      data={matched.slice(0, 10)}
                      keyExtractor={item => `${sec.key}-${item.id}`}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.shelfListContent}
                      renderItem={({ item }) => (
                        <Pressable
                          style={[cardStyle, styles.shelfCardFrame]}
                          onPress={() =>
                            openTemplate(item, matched, sec.toolType)
                          }
                        >
                          {renderThumbnailMedia(
                            item,
                            sec.icon,
                            sec.tint,
                            sec.iconColor,
                          )}
                        </Pressable>
                      )}
                    />
                  ) : (
                    <FlatList
                      horizontal
                      data={[1, 2, 3]}
                      keyExtractor={n => `${sec.key}-starter-${n}`}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.shelfListContent}
                      renderItem={() => (
                        <Pressable
                          style={[
                            cardStyle,
                            styles.shelfCardFrame,
                            { backgroundColor: sec.tint },
                          ]}
                          onPress={() => openBlankCreate(sec.toolType)}
                        >
                          <Icon
                            name={sec.icon as any}
                            size={28}
                            color={sec.iconColor}
                          />
                          <Text
                            style={[
                              styles.starterShelfLabel,
                              { color: sec.iconColor },
                            ]}
                          >
                            Create {sec.title}
                          </Text>
                        </Pressable>
                      )}
                    />
                  )}
                </View>
              );
            })}

            {/* 3. Festival Templates */}
            {festivalCards.length > 0 && (
              <View style={styles.block}>
                <View style={styles.shelfHeader}>
                  <Text style={styles.sectionHeadingNoMargin}>Festivals</Text>
                  <Pressable onPress={() => setShowAllFestivals(true)}>
                    <Text style={styles.viewAllText}>View All</Text>
                  </Pressable>
                </View>
                <FlatList
                  horizontal
                  data={festivalCards.slice(0, 10)}
                  keyExtractor={({ festival }) => `pers-fest-${festival.key}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.shelfListContent}
                  renderItem={({ item: { festival, templates } }) => (
                    <Pressable
                      style={styles.shelfSquareWrap}
                      onPress={() => {
                        setSelectedFestival(festival);
                        setQuery('');
                      }}
                    >
                      <View
                        style={[
                          styles.shelfSquareCard,
                          styles.shelfCardFrame,
                        ]}
                      >
                        {renderThumbnailMedia(
                          templates[0],
                          'calendar-outline',
                          '#EDE9FE',
                          PURPLE,
                        )}
                      </View>
                      <Text style={styles.catLabel} numberOfLines={1}>
                        {festival.emoji} {festival.name}
                      </Text>
                    </Pressable>
                  )}
                />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(
  c: ThemeColors,
  topInset: number,
  catCardWidth: number,
  threeColWidth: number,
) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 8,
    },

    fixedTop: {
      backgroundColor: c.screen,
      paddingHorizontal: 16,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
      gap: 12,
    },

    headerTitle: {
      textAlign: 'center',
      fontSize: 19,
      fontWeight: '800',
      color: c.text,
    },

    segmentWrap: {
      flexDirection: 'row',
      backgroundColor: c.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: c.border,
      padding: 3,
    },

    segmentBtn: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
    },

    segmentBtnActive: {
      backgroundColor: PURPLE,
    },

    segmentText: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },

    segmentTextActive: {
      color: '#FFFFFF',
    },

    searchBar: {
      height: 45,
      borderRadius: 12,
      backgroundColor: c.iconBg,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      gap: 8,
    },

    searchInput: {
      flex: 1,
      fontSize: 14,
      color: c.text,
      paddingVertical: 0,
    },

    subHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },

    subHeaderTitle: {
      flex: 1,
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },

    subCreateBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: PURPLE,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 18,
    },

    subCreateBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },

    scrollContent: {
      paddingTop: 14,
      paddingBottom: 100,
      flexGrow: 1,
    },

    sectionGap: {
      gap: 22,
    },

    block: {
      gap: 10,
    },

    sectionHeading: {
      paddingHorizontal: 16,
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },

    sectionHeadingNoMargin: {
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },

    catGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 16,
      gap: 10,
    },

    catCard: {
      width: catCardWidth,
      alignItems: 'center',
    },

    catImageBox: {
      width: catCardWidth,
      height: catCardWidth,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },

    catFallbackBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },

    catLabel: {
      marginTop: 5,
      fontSize: 11,
      fontWeight: '600',
      color: c.text,
      textAlign: 'center',
      lineHeight: 14,
    },

    threeColGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 16,
      gap: 10,
    },

    threeColCard: {
      width: threeColWidth,
    },

    threeColImageBox: {
      width: threeColWidth,
      height: threeColWidth,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },

    videoCatCard: {
      width: threeColWidth,
      alignItems: 'center',
    },

    videoCatBox: {
      width: threeColWidth,
      height: Math.round(threeColWidth * 1.48),
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },

    videoCenterPlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.22)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    videoPlaceholder: {
      flex: 1,
      backgroundColor: '#1F1A2E',
      alignItems: 'center',
      justifyContent: 'center',
    },

    videoCornerBadge: {
      position: 'absolute',
      right: 6,
      bottom: 6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: 'rgba(17,24,39,0.75)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    fillImage: {
      width: '100%',
      height: '100%',
    },

    shelfHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
    },

    shelfTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    newBadge: {
      backgroundColor: '#EF4444',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },

    newBadgeText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
    },

    viewAllText: {
      color: PURPLE,
      fontSize: 13,
      fontWeight: '700',
    },

    shelfListContent: {
      paddingHorizontal: 16,
      gap: 10,
    },

    shelfCardFrame: {
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    shelfWideCard: {
      width: 175,
      height: 106,
    },

    shelfPortraitCard: {
      width: 108,
      height: 148,
    },

    shelfSquareWrap: {
      width: 110,
      alignItems: 'center',
    },

    shelfSquareCard: {
      width: 110,
      height: 110,
    },

    starterShelfLabel: {
      fontSize: 11,
      fontWeight: '700',
      marginTop: 6,
    },

    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
      paddingHorizontal: 24,
      gap: 12,
    },

    centerText: {
      fontSize: 13,
      color: c.subText,
      textAlign: 'center',
    },

    createBtnLarge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: PURPLE,
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 22,
    },

    createBtnLargeText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
  });
}