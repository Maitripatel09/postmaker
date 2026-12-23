import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';

import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavigation } from '@react-navigation/native';
import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { verifyBusinessAccount } from '../utils/businessGate';

import CreateScreen, { type ToolType } from '../Home/CreateScreen';

const PURPLE = '#7C3AED';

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
    keywords: ['festive sale', 'big sale', 'video sale'],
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

const PERSONALIZE_BRAND_CATEGORIES: CategoryDef[] = [
  {
    key: 'icard',
    title: 'iCard',
    icon: 'id-card-outline',
    tint: '#DBEAFE',
    iconColor: '#1D4ED8',
    toolType: 'card',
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
    keywords: ['letterhead', 'letter head', 'company pad'],
  },
  {
    key: 'certificate',
    title: 'Certificate',
    icon: 'ribbon-outline',
    tint: '#FEF3C7',
    iconColor: '#B45309',
    toolType: 'photo',
    keywords: ['certificate', 'certification', 'diploma', 'award certificate'],
  },
  {
    key: 'logo',
    title: 'Logo',
    icon: 'shapes-outline',
    tint: '#EDE9FE',
    iconColor: '#6D28D9',
    toolType: 'logo',
    keywords: ['logo template', 'business logo', 'brand logo', 'logo'],
  },
];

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
  const [createType, setCreateType] = useState<ToolType | null>(null);

  const searchTerm = query.trim().toLowerCase();

  const searchMatchingCategories = useMemo(() => {
    if (!searchTerm) return [];
    const pool =
      segment === 'business'
        ? [...BUSINESS_CATEGORIES, ...VIDEO_CATEGORIES]
        : [...PERSONALIZE_CUSTOM_DESIGNS, ...PERSONALIZE_BRAND_CATEGORIES];
    return pool.filter(c =>
      [c.title, ...c.keywords].join(' ').toLowerCase().includes(searchTerm),
    );
  }, [searchTerm, segment]);

  const openBlankCreate = async (tool: ToolType = 'photo') => {
    const allowed = await verifyBusinessAccount(navigation);
    if (!allowed) return;
    setCreateType(tool);
  };

  if (createType !== null) {
    return (
      <CreateScreen
        type={createType}
        onBack={() => {
          setCreateType(null);
        }}
      />
    );
  }

  const renderCategoryTile = (cat: CategoryDef) => (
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
      <View style={[styles.catImageBox, { backgroundColor: cat.tint }]}>
        <View style={styles.catFallbackBox}>
          <Icon name={cat.icon as any} size={28} color={cat.iconColor} />
        </View>
      </View>
      <Text style={styles.catLabel} numberOfLines={2}>
        {cat.title}
      </Text>
    </Pressable>
  );

  const renderVideoCategoryTile = (vCat: CategoryDef) => (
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
      accessibilityRole="button"
      accessibilityLabel={vCat.title}
    >
      <View style={[styles.videoCatBox, { backgroundColor: vCat.tint }]}>
        <View style={styles.catFallbackBox}>
          <Icon name={vCat.icon as any} size={32} color={vCat.iconColor} />
        </View>
      </View>
      <Text style={styles.catLabel} numberOfLines={2}>
        {vCat.title}
      </Text>
    </Pressable>
  );

  const isSubView = selectedCategory !== null;

  return (
    <View style={styles.screen}>
      {/* FIXED HEADER & SEARCH */}
      <View style={styles.fixedTop}>
        {isSubView ? (
          <View style={styles.subHeader}>
            <Pressable
              style={styles.backBtn}
              onPress={() => {
                setSelectedCategory(null);
                setQuery('');
              }}
              accessibilityRole="button"
            >
              <Icon name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <Text style={styles.subHeaderTitle} numberOfLines={1}>
              {selectedCategory.title}
            </Text>
            <Pressable
              style={styles.subCreateBtn}
              onPress={() => openBlankCreate(selectedCategory.toolType)}
            >
              <Icon name="add" size={16} color="#FFFFFF" />
              <Text style={styles.subCreateBtnText}>Create</Text>
            </Pressable>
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
                onPress={() => {
                  setSegment('business');
                  setQuery('');
                }}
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
                onPress={() => {
                  setSegment('personalize');
                  setQuery('');
                }}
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

        {!isSubView && (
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
        )}
      </View>

      {/* SCROLLABLE BODY */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {selectedCategory !== null ? (
          <View style={styles.centerBox}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: selectedCategory.tint },
              ]}
            >
              <Icon
                name={selectedCategory.icon as any}
                size={40}
                color={selectedCategory.iconColor}
              />
            </View>
            <Text style={styles.emptyTitle}>{selectedCategory.title}</Text>
            <Text style={styles.centerText}>
              No templates available yet. Create your own design from scratch.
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
        ) : searchTerm.length > 0 ? (
          searchMatchingCategories.length === 0 ? (
            <View style={styles.centerBox}>
              <Icon name="search-outline" size={48} color={colors.subText} />
              <Text style={styles.centerText}>
                No results found for "{query.trim()}"
              </Text>
            </View>
          ) : (
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Categories</Text>
              <View style={styles.catGrid}>
                {searchMatchingCategories.map(renderCategoryTile)}
              </View>
            </View>
          )
        ) : segment === 'business' ? (
          /* ================= BUSINESS SEGMENT ================= */
          <View style={styles.sectionGap}>
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Categories</Text>
              <View style={styles.catGrid}>
                {BUSINESS_CATEGORIES.map(renderCategoryTile)}
              </View>
            </View>

            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Video Categories</Text>
              <View style={styles.threeColGrid}>
                {VIDEO_CATEGORIES.map(renderVideoCategoryTile)}
              </View>
            </View>
          </View>
        ) : (
          /* ================= PERSONALIZE SEGMENT ================= */
          <View style={styles.sectionGap}>
            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Custom Designs</Text>
              <View style={styles.catGrid}>
                {PERSONALIZE_CUSTOM_DESIGNS.map(renderCategoryTile)}
              </View>
            </View>

            <View style={styles.block}>
              <Text style={styles.sectionHeading}>Cards & Branding</Text>
              <View style={styles.catGrid}>
                {PERSONALIZE_BRAND_CATEGORIES.map(renderCategoryTile)}
              </View>
            </View>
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

    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
      paddingHorizontal: 24,
      gap: 12,
    },

    emptyIconCircle: {
      width: 78,
      height: 78,
      borderRadius: 39,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },

    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
      textAlign: 'center',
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
      marginTop: 4,
    },

    createBtnLargeText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
  });
}