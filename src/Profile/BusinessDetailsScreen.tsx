import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Image,
  ScrollView,
  Alert,
  KeyboardTypeOptions,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { requestImageMediaPermission } from '../utils/permissions';

const COLORS = {
  background: '#FFFFFF',
  surface: '#F5F3FF',
  border: '#DDD6FE',
  accent: '#7C3AED',
  accentDark: '#6D28D9',
  text: '#1F1B2E',
  subText: '#6B6880',
  white: '#FFFFFF',
  required: '#E53935',
};

const CATEGORIES = [
  'Real Estate',
  'Tiles, Marble & Ceramic',
  'Clothes Business',
  'Dairy & Sweets Store',
  'Electrical Services Provider',
  'Supermarket & Grocery Store',
  'Hardware & Sanitaryware',
  'Tours & Travels',
  'Wood Business',
  'Restaurant, Cafe & Catering',
  'Furniture',
  'Advocate',
  'Agriculture Business',
  'Automobile Consultant',
  'Chartered Accountant',
  'Chemical Business',
  'Hospital, Clinics & Healthcare',
  'Storage & Warehouse',
  'Cosmetic Store',
  'Education & Coaching Classes',
  'Event Agency & Decorator',
  'Banking & Finance',
  'Electronics',
  'Graphics Designing',
  'Gym, Yoga & Fitness Center',
  'Logistics',
  'Jewellery',
  'Lighting Business',
  'Medical & Pharmacy',
  'Social Activities',
  'IT & Software',
  'Retail',
  'Food & Beverage',
  'Other',
];

const CATEGORY_ICONS: Record<string, string> = {
  'Real Estate': 'business-outline',
  'Tiles, Marble & Ceramic': 'grid-outline',
  'Clothes Business': 'shirt-outline',
  'Dairy & Sweets Store': 'cafe-outline',
  'Electrical Services Provider': 'flash-outline',
  'Supermarket & Grocery Store': 'cart-outline',
  'Hardware & Sanitaryware': 'construct-outline',
  'Tours & Travels': 'airplane-outline',
  'Wood Business': 'hammer-outline',
  'Restaurant, Cafe & Catering': 'restaurant-outline',
  Furniture: 'bed-outline',
  Advocate: 'briefcase-outline',
  'Agriculture Business': 'leaf-outline',
  'Automobile Consultant': 'car-outline',
  'Chartered Accountant': 'calculator-outline',
  'Chemical Business': 'flask-outline',
  'Hospital, Clinics & Healthcare': 'medkit-outline',
  'Storage & Warehouse': 'file-tray-stacked-outline',
  'Cosmetic Store': 'color-palette-outline',
  'Education & Coaching Classes': 'school-outline',
  'Event Agency & Decorator': 'calendar-outline',
  'Banking & Finance': 'cash-outline',
  Electronics: 'phone-portrait-outline',
  'Graphics Designing': 'images-outline',
  'Gym, Yoga & Fitness Center': 'fitness-outline',
  Logistics: 'cube-outline',
  Jewellery: 'diamond-outline',
  'Lighting Business': 'bulb-outline',
  'Medical & Pharmacy': 'medical-outline',
  'Social Activities': 'people-outline',
  'IT & Software': 'laptop-outline',
  Retail: 'storefront-outline',
  'Food & Beverage': 'fast-food-outline',
  Other: 'apps-outline',
};

const SOCIAL_FIELDS = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'twitter', label: 'Twitter' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'youtube', label: 'YouTube' },
] as const;

const WATERMARK_SLOTS = [
  { key: 'darkLogo', label: 'Dark Logo' },
  { key: 'lightWatermark', label: 'Light Watermark' },
  { key: 'darkWatermark', label: 'Dark Watermark' },
] as const;

export type Business = {
  id: string;
  category: string;
  businessName: string;
  tagline?: string;
  mobile: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  logo: string | null;
  lightLogo?: string | null;
  darkLogo?: string | null;
  lightWatermark?: string | null;
  darkWatermark?: string | null;
  images: Record<string, string | null>;
  social: Record<string, string>;
};

type InputTextProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function InputText({
  label,
  value,
  onChangeText,
  required = false,
  multiline = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}: InputTextProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>
        {label}
        {required ? ' *' : ''}
      </Text>

      <TextInput
        style={[styles.input, multiline && styles.textArea]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        placeholder={`Enter ${label}`}
        placeholderTextColor={COLORS.subText}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  backButton: {
    padding: 6,
  },
  headerButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9,
  },
  headerButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: COLORS.accentDark,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 18,
    paddingBottom: 125,
  },
  logoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },
  uploadBox: {
    width: 86,
    height: 86,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.accent,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  uploadImage: {
    width: '100%',
    height: '100%',
  },
  logoText: {
    flex: 1,
  },
  logoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  inputGroup: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1.3,
    borderColor: COLORS.accent,
    borderRadius: 5,
    backgroundColor: COLORS.white,
    fontSize: 14,
    color: COLORS.text,
  },
  textArea: {
    minHeight: 90,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  selectBox: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1.3,
    borderColor: COLORS.accent,
    borderRadius: 5,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingRight: 10,
  },

  // Full-screen Categories page
  categoryScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  categoryHeader: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EEEEEE',
  },
  categoryBackButton: {
    position: 'absolute',
    left: 12,
    padding: 8,
  },
  categoryHeaderTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: '#292929',
  },
  categorySearchContainer: {
    height: 54,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#AAAAAA',
  },
  categorySearchInput: {
    flex: 1,
    fontSize: 16,
    color: '#222222',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  categoryList: {
    flex: 1,
  },
  categoryRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 16,
  },
  categoryIconBox: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryRowText: {
    flex: 1,
    fontSize: 16,
    color: '#292929',
  },
  categoryEmptyText: {
    padding: 24,
    textAlign: 'center',
    fontSize: 15,
    color: '#777777',
  },

  collapseCard: {
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  collapseHeader: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  collapseTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  collapseBody: {
    paddingHorizontal: 15,
    paddingBottom: 18,
    gap: 20,
  },
  watermarkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  watermarkItem: {
    width: '31%',
    alignItems: 'center',
    gap: 8,
  },
  watermarkBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  watermarkLabel: {
    fontSize: 11,
    color: COLORS.subText,
    textAlign: 'center',
  },
  socialList: {
    gap: 12,
  },
  socialTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  socialLabel: {
    width: 82,
    fontSize: 12,
    color: COLORS.subText,
  },
  socialInput: {
    flex: 1,
  },
  deleteButton: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.required,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: COLORS.required,
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  primaryButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

type BusinessDetailsScreenProps = {
  business?: Business | null;
  onSave: (business: Business) => void | Promise<void>;
  onDelete?: (id: string) => void;
  onBack: () => void;
  onFinish: (business: Business) => void;
};

export default function BusinessDetailsScreen({
  business,
  onSave,
  onDelete,
  onBack,
  onFinish,
}: BusinessDetailsScreenProps) {
  const insets = useSafeAreaInsets();
  const isEditing = !!business;

  const [logo, setLogo] = useState<string | null>(business?.logo ?? null);
  const [category, setCategory] = useState(
    business?.category ?? CATEGORIES[0],
  );
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  const [form, setForm] = useState({
    businessName: business?.businessName ?? '',
    tagline: business?.tagline ?? '',
    mobile: business?.mobile ?? '',
    whatsapp: business?.whatsapp ?? '',
    email: business?.email ?? '',
    website: business?.website ?? '',
    address: business?.address ?? '',
  });

  const [moreOpen, setMoreOpen] = useState(true);

  const [images, setImages] = useState<Record<string, string | null>>(
    business?.images ?? {},
  );

  const [social, setSocial] = useState<Record<string, string>>(
    business?.social ?? {},
  );

  const filteredCategories = useMemo(
    () =>
      CATEGORIES.filter(item =>
        item.toLowerCase().includes(categorySearch.trim().toLowerCase()),
      ),
    [categorySearch],
  );

  const footerStyle = useMemo(
    () => [styles.footer, { paddingBottom: insets.bottom + 12 }],
    [insets.bottom],
  );

  const updateField =
    (key: keyof typeof form) => (value: string) => {
      setForm(previous => ({
        ...previous,
        [key]: value,
      }));
    };

  const pickImage = async (onPicked: (uri: string) => void) => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert(
          'Photo Error',
          result.errorMessage || 'Unable to select photo.',
        );
        return;
      }

      const uri = result.assets?.[0]?.uri;

      if (uri) {
        onPicked(uri);
      }
    } catch {
      Alert.alert('Error', 'Unable to open the photo gallery.');
    }
  };

  const handleFinish = async () => {
    if (!form.businessName.trim()) {
      Alert.alert('Required', 'Business Name is required.');
      return;
    }

    const saved: Business = {
      id: business?.id ?? Date.now().toString(),
      category,
      ...form,
      logo,
      lightLogo: logo,
      darkLogo: images.darkLogo ?? logo,
      lightWatermark: images.lightWatermark ?? logo,
      darkWatermark: images.darkWatermark ?? images.darkLogo ?? logo,
      images,
      social,
    };

    // Wait for the parent save to finish before opening Frames.
    try {
      await onSave(saved);
      onFinish(saved);
    } catch (error: any) {
      Alert.alert(
        'Save failed',
        error?.message ?? 'Unable to save business details. Please try again.',
      );
    }
  };

  const confirmDelete = () => {
    if (!business || !onDelete) {
      return;
    }

    Alert.alert(
      'Delete business',
      `Delete "${business.businessName}"? This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(business.id);
            onBack();
          },
        },
      ],
    );
  };

  // ==========================================================
  // FULL-SCREEN CATEGORY SELECTION
  // ==========================================================
  if (categoryOpen) {
    return (
      <View style={[styles.categoryScreen, { paddingTop: insets.top }]}>
        <View style={styles.categoryHeader}>
          <Pressable
            style={styles.categoryBackButton}
            onPress={() => {
              setCategoryOpen(false);
              setCategorySearch('');
            }}
            accessibilityRole="button"
            accessibilityLabel="Back to business details"
          >
            <Icon name="arrow-back" size={24} color="#292929" />
          </Pressable>

          <Text style={styles.categoryHeaderTitle}>Categories</Text>
        </View>

        <View style={styles.categorySearchContainer}>
          <Icon name="search-outline" size={23} color="#333333" />

          <TextInput
            style={styles.categorySearchInput}
            placeholder="Search your category"
            placeholderTextColor="#777777"
            value={categorySearch}
            onChangeText={setCategorySearch}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {categorySearch.length > 0 && (
            <Pressable onPress={() => setCategorySearch('')}>
              <Icon name="close-circle" size={20} color="#777777" />
            </Pressable>
          )}
        </View>

        <ScrollView
          style={styles.categoryList}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {filteredCategories.map(item => (
            <Pressable
              key={item}
              style={styles.categoryRow}
              onPress={() => {
                setCategory(item);
                setCategoryOpen(false);
                setCategorySearch('');
              }}
            >
              <View style={styles.categoryIconBox}>
                <Icon
                  name={
                    CATEGORY_ICONS[item] as React.ComponentProps<
                      typeof Icon
                    >['name']
                  }
                  size={27}
                  color={COLORS.accent}
                />
              </View>

              <Text style={styles.categoryRowText}>{item}</Text>

              {category === item && (
                <Icon
                  name="checkmark-circle"
                  size={22}
                  color={COLORS.accent}
                />
              )}
            </Pressable>
          ))}

          {filteredCategories.length === 0 && (
            <Text style={styles.categoryEmptyText}>No categories found</Text>
          )}
        </ScrollView>
      </View>
    );
  }

  // ==========================================================
  // BUSINESS DETAILS PAGE
  // ==========================================================
  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
        >
          <Icon name="arrow-back" size={23} color={COLORS.text} />
        </Pressable>

        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Business' : 'Add Business'}
        </Text>

        <Pressable
          onPress={handleFinish}
          style={({ pressed }) => [
            styles.headerButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.headerButtonText}>Finish</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Business Logo */}
        <View style={styles.logoCard}>
          <Pressable
            style={styles.uploadBox}
            onPress={() => pickImage(setLogo)}
            accessibilityRole="button"
          >
            {logo ? (
              <Image
                source={{ uri: logo }}
                style={styles.uploadImage}
                resizeMode="contain"
              />
            ) : (
              <Icon name="add" size={32} color={COLORS.accent} />
            )}
          </Pressable>

          <View style={styles.logoText}>
            <Text style={styles.logoTitle}>Upload Your Business Logo</Text>
          </View>
        </View>

        {/* Category */}
        <View>
          <Text style={styles.sectionLabel}>Business Category</Text>

          <Pressable
            style={styles.selectBox}
            onPress={() => {
              setCategorySearch('');
              setCategoryOpen(true);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.selectText}>{category}</Text>

            <Icon name="chevron-forward" size={20} color={COLORS.accent} />
          </Pressable>
        </View>

        <InputText
          label="Business Name"
          required
          value={form.businessName}
          onChangeText={updateField('businessName')}
        />

        <InputText
          label="Tagline / Slogan"
          value={form.tagline}
          onChangeText={updateField('tagline')}
        />

        <InputText
          label="Mobile No"
          value={form.mobile}
          onChangeText={updateField('mobile')}
          keyboardType="phone-pad"
        />

        <InputText
          label="WhatsApp No"
          value={form.whatsapp}
          onChangeText={updateField('whatsapp')}
          keyboardType="phone-pad"
        />

        <InputText
          label="Email Id"
          value={form.email}
          onChangeText={updateField('email')}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <InputText
          label="Website"
          value={form.website}
          onChangeText={updateField('website')}
          keyboardType="url"
          autoCapitalize="none"
        />

        <InputText
          label="Address"
          value={form.address}
          onChangeText={updateField('address')}
          multiline
        />

        {/* More Business Info */}
        <View style={styles.collapseCard}>
          <Pressable
            style={styles.collapseHeader}
            onPress={() => setMoreOpen(previous => !previous)}
            accessibilityRole="button"
          >
            <Icon
              name={moreOpen ? 'chevron-up' : 'chevron-down'}
              size={19}
              color={COLORS.accent}
            />

            <Text style={styles.collapseTitle}>
              More Business Info (Optional)
            </Text>
          </Pressable>

          {moreOpen && (
            <View style={styles.collapseBody}>
              <View style={styles.watermarkRow}>
                {WATERMARK_SLOTS.map(slot => (
                  <View key={slot.key} style={styles.watermarkItem}>
                    <Pressable
                      style={styles.watermarkBox}
                      onPress={() =>
                        pickImage(uri =>
                          setImages(previous => ({
                            ...previous,
                            [slot.key]: uri,
                          })),
                        )
                      }
                      accessibilityRole="button"
                    >
                      {images[slot.key] ? (
                        <Image
                          source={{ uri: images[slot.key] as string }}
                          style={styles.uploadImage}
                          resizeMode="contain"
                        />
                      ) : (
                        <Icon name="add" size={26} color={COLORS.accent} />
                      )}
                    </Pressable>

                    <Text style={styles.watermarkLabel}>{slot.label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.socialList}>
                <Text style={styles.socialTitle}>
                  Social Media Name (Optional)
                </Text>

                {SOCIAL_FIELDS.map(item => (
                  <View key={item.key} style={styles.socialRow}>
                    <Text style={styles.socialLabel}>{item.label}</Text>

                    <View style={styles.socialInput}>
                      <InputText
                        label={item.label}
                        value={social[item.key] ?? ''}
                        onChangeText={value =>
                          setSocial(previous => ({
                            ...previous,
                            [item.key]: value,
                          }))
                        }
                        autoCapitalize="none"
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {isEditing && onDelete && (
          <Pressable
            onPress={confirmDelete}
            style={styles.deleteButton}
            accessibilityRole="button"
          >
            <Text style={styles.deleteButtonText}>Delete business</Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={footerStyle}>
        <Pressable
          onPress={handleFinish}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>
            {isEditing ? 'Save Changes' : 'Finish & Go Next'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}