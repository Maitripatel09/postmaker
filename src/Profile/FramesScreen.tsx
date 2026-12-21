/* eslint-disable react-native/no-inline-styles */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { getBusinesses } from '../api/business';
import { getUser } from '../api/auth';
import type { Business } from '../Profile/BusinessDetailsScreen';
import ArtisticFrameCanvas from './frames/ArtisticFrameCanvas';
import type {
  ArtisticLayout,
  BusinessFrame,
  FrameCategory,
  FrameCategoryFilter,
  FrameCornerShape,
  FrameStyle,
  FrameType,
  FrameVariant,
} from './frames/types';

export { ArtisticFrameCanvas };
export type {
  ArtisticLayout,
  BusinessFrame,
  FrameCategory,
  FrameCategoryFilter,
  FrameCornerShape,
  FrameStyle,
  FrameType,
  FrameVariant,
};

export const FRAME_CATEGORIES: { id: FrameCategoryFilter; label: string }[] = [];
export const FRAME_TYPES: FrameType[] = [];

export const SAVED_FRAMES_KEY = '@digitalpost_saved_frames';
const CURRENT_USER_KEY = '@digitalpost_current_user_id';
export const savedFramesKeyForUser = (uid: string) =>
  `${SAVED_FRAMES_KEY}_${uid}`;

// ==========================================
// NEW ARTISTIC FRAME DESIGNS (25 from ArtisticFrameCanvas)
// ==========================================
export const BUSINESS_FRAMES: BusinessFrame[] = [
  { id: 'business-red-diagonal', name: 'Red Corner Ribbon', category: 'business', primary: '#FFFFFF', secondary: '#1E293B', accent: '#DC2626', style: 'classic-ribbon', artisticLayout: 'business-red-diagonal' as ArtisticLayout },
  { id: 'business-modern-04', name: 'Red Contact Strip', category: 'business', primary: '#FFFFFF', secondary: '#1E293B', accent: '#DC2626', style: 'classic-ribbon', artisticLayout: 'business-modern-04' as ArtisticLayout },
  { id: 'business-yellow-blue-footer', name: 'Yellow Blue Curve', category: 'business', primary: '#FFFFFF', secondary: '#1E3A8A', accent: '#2563EB', style: 'classic-ribbon', artisticLayout: 'business-yellow-blue-footer' as ArtisticLayout },
  { id: 'business-green-red-footer', name: 'Green Red Ribbon', category: 'business', primary: '#FFFFFF', secondary: '#DC2626', accent: '#16A34A', style: 'classic-ribbon', artisticLayout: 'business-green-red-footer' as ArtisticLayout },
  { id: 'business-gold-footer', name: 'Orange Charcoal Split', category: 'business', primary: '#FFFFFF', secondary: '#1E293B', accent: '#EA580C', style: 'classic-ribbon', artisticLayout: 'business-gold-footer' as ArtisticLayout },
  { id: 'business-blue-contact', name: 'Blue Orange Tab', category: 'business', primary: '#FFFFFF', secondary: '#1D4ED8', accent: '#EA580C', style: 'classic-ribbon', artisticLayout: 'business-blue-contact' as ArtisticLayout },
  { id: 'business-modern-09', name: 'Navy Green Slant', category: 'business', primary: '#FFFFFF', secondary: '#1E3A8A', accent: '#16A34A', style: 'classic-ribbon', artisticLayout: 'business-modern-09' as ArtisticLayout },
  { id: 'business-modern-10', name: 'Red Blue Diagonal', category: 'business', primary: '#FFFFFF', secondary: '#1D4ED8', accent: '#DC2626', style: 'classic-ribbon', artisticLayout: 'business-modern-10' as ArtisticLayout },
  { id: 'business-black-contact', name: 'Pink Dark Pill', category: 'business', primary: '#FFFFFF', secondary: '#111827', accent: '#EC4899', style: 'classic-ribbon', artisticLayout: 'business-black-contact' as ArtisticLayout },
  { id: 'business-teal-geometric', name: 'Blue Gold Chevron', category: 'business', primary: '#FFFFFF', secondary: '#1E3A8A', accent: '#D97706', style: 'classic-ribbon', artisticLayout: 'business-teal-geometric' as ArtisticLayout },
  { id: 'business-teal-wave', name: 'Teal Dark Wave', category: 'business', primary: '#FFFFFF', secondary: '#134E4A', accent: '#0D9488', style: 'classic-ribbon', artisticLayout: 'business-teal-wave' as ArtisticLayout },
  { id: 'business-purple-gold', name: 'Purple Gold Strip', category: 'business', primary: '#FFFFFF', secondary: '#581C87', accent: '#F59E0B', style: 'classic-ribbon', artisticLayout: 'business-purple-gold' as ArtisticLayout },
  { id: 'business-cyan-navy', name: 'Cyan Navy Slant', category: 'business', primary: '#FFFFFF', secondary: '#0F172A', accent: '#06B6D4', style: 'classic-ribbon', artisticLayout: 'business-cyan-navy' as ArtisticLayout },
  { id: 'business-maroon-gold', name: 'Maroon Gold Border', category: 'business', primary: '#FFFFFF', secondary: '#7F1D1D', accent: '#D97706', style: 'classic-ribbon', artisticLayout: 'business-maroon-gold' as ArtisticLayout },
  { id: 'business-indigo-coral', name: 'Indigo Coral Bar', category: 'business', primary: '#FFFFFF', secondary: '#312E81', accent: '#F43F5E', style: 'classic-ribbon', artisticLayout: 'business-indigo-coral' as ArtisticLayout },
  { id: 'business-emerald-pill', name: 'Emerald Dark Pill', category: 'business', primary: '#FFFFFF', secondary: '#064E3B', accent: '#10B981', style: 'classic-ribbon', artisticLayout: 'business-emerald-pill' as ArtisticLayout },
  { id: 'business-amber-curve', name: 'Amber Charcoal Curve', category: 'business', primary: '#FFFFFF', secondary: '#1F2937', accent: '#F59E0B', style: 'classic-ribbon', artisticLayout: 'business-amber-curve' as ArtisticLayout },
  { id: 'business-rose-diagonal', name: 'Rose Slate Diagonal', category: 'business', primary: '#FFFFFF', secondary: '#334155', accent: '#E11D48', style: 'classic-ribbon', artisticLayout: 'business-rose-diagonal' as ArtisticLayout },
  { id: 'business-sky-tab', name: 'Sky Indigo Tab', category: 'business', primary: '#FFFFFF', secondary: '#312E81', accent: '#0284C7', style: 'classic-ribbon', artisticLayout: 'business-sky-tab' as ArtisticLayout },
  { id: 'business-bronze-ribbon', name: 'Bronze Dark Ribbon', category: 'business', primary: '#FFFFFF', secondary: '#1C1917', accent: '#B45309', style: 'classic-ribbon', artisticLayout: 'business-bronze-ribbon' as ArtisticLayout },
  { id: 'business-violet-silver', name: 'Violet Silver Bar', category: 'business', primary: '#FFFFFF', secondary: '#4C1D95', accent: '#C4B5FD', style: 'classic-ribbon', artisticLayout: 'business-violet-silver' as ArtisticLayout },
  { id: 'business-forest-lime', name: 'Forest Lime Slant', category: 'business', primary: '#FFFFFF', secondary: '#14532D', accent: '#84CC16', style: 'classic-ribbon', artisticLayout: 'business-forest-lime' as ArtisticLayout },
  { id: 'business-steel-orange', name: 'Steel Orange Split', category: 'business', primary: '#FFFFFF', secondary: '#334155', accent: '#EA580C', style: 'classic-ribbon', artisticLayout: 'business-steel-orange' as ArtisticLayout },
  { id: 'business-crimson-chevron', name: 'Crimson Gold Chevron', category: 'business', primary: '#FFFFFF', secondary: '#991B1B', accent: '#FBBF24', style: 'classic-ribbon', artisticLayout: 'business-crimson-chevron' as ArtisticLayout },
  { id: 'business-midnight-teal', name: 'Midnight Teal Box', category: 'business', primary: '#FFFFFF', secondary: '#0F172A', accent: '#14B8A6', style: 'classic-ribbon', artisticLayout: 'business-midnight-teal' as ArtisticLayout },
];

/** Reads saved frames from local storage for the current user. */
export async function resolveSavedFrames(): Promise<BusinessFrame[]> {
  try {
    const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
    const stored = await AsyncStorage.getItem(savedFramesKeyForUser(uid));

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);
    const savedIds = Array.isArray(parsed)
      ? parsed
        .map((item: { id?: string } | null) => item?.id)
        .filter((id): id is string => Boolean(id))
      : [];

    const idSet = new Set(savedIds);
    return BUSINESS_FRAMES.filter(frame => idSet.has(frame.id));
  } catch {
    return [];
  }
}

type Props = {
  onBack?: () => void;
  onSelectFrames?: (frames: BusinessFrame[]) => void;
};

const getBusinessAddress = (business?: Business | null): string => {
  const raw: any = business ?? {};
  const value =
    raw.address ?? raw.businessAddress ?? raw.location ?? raw.officeAddress;

  if (!value) return '';
  if (typeof value === 'string') return value.trim();

  return [
    value.line1,
    value.street,
    value.area,
    value.city,
    value.state,
    value.pincode ?? value.zip ?? value.postalCode,
    value.country,
  ]
    .filter(part => part !== undefined && part !== null && String(part).trim())
    .map(part => String(part).trim())
    .join(', ');
};

const thumb = StyleSheet.create({
  container: {
    height: 155,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
  },
});

function makeStyles(c: ThemeColors, top: number, bottom: number) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.screen },
    header: {
      paddingTop: top + 8,
      paddingHorizontal: 16,
      paddingBottom: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    back: {
      width: 42,
      height: 42,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headingWrap: { flex: 1 },
    eyebrow: {
      fontSize: 10,
      letterSpacing: 1,
      fontWeight: '800',
      color: c.accent,
    },
    heading: {
      marginTop: 3,
      fontSize: 23,
      fontWeight: '900',
      color: c.text,
    },
    saveTop: {
      backgroundColor: c.accent,
      borderRadius: 12,
      minHeight: 42,
      paddingHorizontal: 13,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    saveTopSaved: { backgroundColor: '#059669' },
    saveTopText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
    disabled: { opacity: 0.6 },
    businessSummary: {
      marginHorizontal: 16,
      marginBottom: 10,
      borderRadius: 14,
      backgroundColor: c.iconBg,
      borderWidth: 1,
      borderColor: c.border,
      padding: 12,
    },
    businessSummaryTitle: {
      color: c.text,
      fontSize: 13,
      fontWeight: '800',
    },
    businessSummaryDetail: {
      color: c.subText,
      fontSize: 11,
      marginTop: 4,
    },
    businessError: { color: c.danger, fontSize: 12, flex: 1, marginRight: 8 },
    retryButton: { paddingHorizontal: 10, paddingVertical: 6 },
    retryButtonText: { color: c.accent, fontSize: 12, fontWeight: '800' },
    loadingFull: { flex: 1, justifyContent: 'center' },
    loadingText: {
      color: c.subText,
      fontSize: 13,
      textAlign: 'center',
      paddingVertical: 8,
    },
    scroll: { flex: 1 },
    grid: {
      paddingHorizontal: 16,
      paddingBottom: 24,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 13,
      paddingTop: 4,
    },
    card: {
      width: '48.3%',
      borderWidth: 0,
      borderRadius: 18,
      padding: 7,
      backgroundColor: c.iconBg,
      shadowColor: '#182230',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07,
      shadowRadius: 9,
      elevation: 2,
    },
    cardSelected: {
      borderWidth: 2,
      borderColor: c.accent,
      backgroundColor: c.screen,
      shadowOpacity: 0.13,
      elevation: 4,
    },
    thumbWrap: { position: 'relative' },
    selectedBadge: {
      position: 'absolute',
      top: 5,
      right: 5,
      width: 23,
      height: 23,
      borderRadius: 12,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: '#FFFFFF',
    },
    name: {
      color: c.text,
      fontWeight: '800',
      fontSize: 12,
      marginTop: 8,
      marginHorizontal: 3,
    },
    subtitle: {
      color: c.subText,
      fontSize: 10,
      marginTop: 3,
      marginHorizontal: 3,
      marginBottom: 3,
    },
    footerBottom: {
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: Math.max(bottom, 10),
      backgroundColor: c.screen,
    },
    footerButton: {
      minHeight: 50,
      borderRadius: 15,
      backgroundColor: c.accent,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    footerButtonSaved: { backgroundColor: '#059669' },
    footerButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
    emptyText: {
      color: c.subText,
      fontSize: 13,
      textAlign: 'center',
      paddingVertical: 24,
    },
    addMoreRow: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
    addMoreBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.accent,
      backgroundColor: c.iconBg,
    },
    addMoreText: { color: c.accent, fontSize: 13, fontWeight: '800' },
  });
}

function getLoggedInUserId(response: any): string {
  const candidates = [
    response?.user?._id,
    response?.user?.id,
    response?.user?.userId,
    response?.data?.user?._id,
    response?.data?.user?.id,
    response?.data?.user?.userId,
    response?.data?._id,
    response?.data?.id,
    response?.data?.userId,
    response?._id,
    response?.id,
    response?.userId,
  ];
  const userId = candidates.find(
    v => typeof v === 'string' && v.trim().length > 0,
  );
  return userId ? String(userId) : '';
}

// ==========================================
// FRAME THUMBNAIL (White Background + ArtisticFrameCanvas)
// ==========================================
export function FrameThumbnail({
  frame,
  business,
  height = 155,
  transparent = false,
  aspectRatio,
  posterUri,
}: {
  frame: BusinessFrame;
  business?: Business | null;
  height?: number;
  transparent?: boolean;
  aspectRatio?: number;
  posterUri?: string | null;
}) {
  const { cornerShape } = frame;
  const companyName = business?.businessName || '';
  const mobile = business?.mobile || '';
  const email = business?.email || '';
  const address = getBusinessAddress(business);

  const resolvedRadius =
    cornerShape === 'sharp' ? 4 : cornerShape === 'pill' ? 18 : 12;

  const containerStyle = useMemo(
    () => ({
      height: aspectRatio ? undefined : height,
      aspectRatio,
      backgroundColor: transparent ? 'transparent' : '#FFFFFF',
      borderRadius: resolvedRadius,
      borderWidth: 0,
    }),
    [height, transparent, aspectRatio, resolvedRadius],
  );

  return (
    <View style={[thumb.container, containerStyle]}>
      <ArtisticFrameCanvas
        frame={frame}
        posterUri={posterUri}
        isThumbnail
        phone={mobile || undefined}
        email={email || undefined}
        address={address || undefined}
        brandTitle={companyName || undefined}
      />
    </View>
  );
}

// ==========================================
// MAIN SCREEN
// ==========================================
export default function FramesScreen({ onBack, onSelectFrames }: Props) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () => makeStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(
    null,
  );
  const [businessLoading, setBusinessLoading] = useState(true);
  const [businessLoadError, setBusinessLoadError] = useState<string | null>(
    null,
  );
  const screenIsActive = useRef(false);
  const businessRequestId = useRef(0);

  const loadBusinesses = useCallback(async () => {
    if (!screenIsActive.current) return;

    const requestId = ++businessRequestId.current;
    const isCurrentRequest = () =>
      screenIsActive.current && requestId === businessRequestId.current;

    setBusinessLoading(true);
    setBusinessLoadError(null);

    try {
      const userResponse = await getUser();
      const userId = getLoggedInUserId(userResponse);
      if (!userId) throw new Error('User ID not found. Please log in again.');

      const result = await getBusinesses(userId);
      if (isCurrentRequest()) {
        setSelectedBusiness(current => {
          if (current) {
            const sameBusiness = result.find(item => item.id === current.id);
            if (sameBusiness) return sameBusiness;
          }
          return result[0] ?? null;
        });
      }
    } catch (error) {
      console.error('Load businesses error:', error);
      if (isCurrentRequest()) {
        setSelectedBusiness(null);
        setBusinessLoadError(
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    } finally {
      if (isCurrentRequest()) setBusinessLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      screenIsActive.current = true;
      setLoading(true);

      const framesPromise = (async () => {
        try {
          const resolved = await resolveSavedFrames();
          if (screenIsActive.current) {
            const savedIds = resolved
              .map(f => f.id)
              .filter(id => BUSINESS_FRAMES.some(bf => bf.id === id));
            setSelectedIds(savedIds);
          }
        } catch (error) {
          console.error('Load frames error:', error);
          if (screenIsActive.current) setSelectedIds([]);
        } finally {
          if (screenIsActive.current) setLoading(false);
        }
      })();

      Promise.all([framesPromise, loadBusinesses()]).catch(error => {
        console.error('Load screen data error:', error);
      });

      return () => {
        screenIsActive.current = false;
        businessRequestId.current += 1;
      };
    }, [loadBusinesses]),
  );

  const toggleFrame = (id: string) => {
    setSelectedIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    );
    setSavedOnce(false);
  };

  const goBack = () => {
    if (onBack) onBack();
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Profile');
  };

  const saveSelectedFrames = async () => {
    if (saving) return;

    if (selectedIds.length === 0) {
      Alert.alert(
        'No frames selected',
        'Please select at least one frame before saving.',
      );
      return;
    }

    setSaving(true);

    try {
      const selectedFrames = BUSINESS_FRAMES.filter(frame =>
        selectedIds.includes(frame.id),
      );
      const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
      await AsyncStorage.setItem(
        savedFramesKeyForUser(uid),
        JSON.stringify(selectedFrames),
      );
      onSelectFrames?.(selectedFrames);
      setSavedOnce(true);
    } catch (error) {
      console.error('Save frames error:', error);
      Alert.alert('Save failed', 'Frames save થઈ શક્યા નથી. ફરી પ્રયાસ કરો.');
    } finally {
      setSaving(false);
    }
  };

  const addableFrames = useMemo(() => {
    const sel = new Set(selectedIds);
    return BUSINESS_FRAMES.filter(f => !sel.has(f.id));
  }, [selectedIds]);

  const addExtraFrame = (frame: BusinessFrame) => {
    setSelectedIds(prev => (prev.includes(frame.id) ? prev : [...prev, frame.id]));
    setSavedOnce(false);
  };

  const disabled = saving || loading;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable
          style={styles.back}
          onPress={goBack}
          accessibilityLabel="Go back"
        >
          <Icon name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.headingWrap}>
          <Text style={styles.eyebrow}>DIGITALPOST • BUSINESS FRAMES</Text>
          <Text style={styles.heading}>Choose Frames</Text>
        </View>

        <Pressable
          style={[
            styles.saveTop,
            savedOnce && styles.saveTopSaved,
            disabled && styles.disabled,
          ]}
          onPress={saveSelectedFrames}
          disabled={disabled}
        >
          <Text style={styles.saveTopText}>
            {saving ? 'SAVING...' : savedOnce ? 'SAVED' : 'SAVE'}
          </Text>
          <Icon
            name={savedOnce ? 'checkmark-done' : 'checkmark'}
            size={16}
            color="#FFFFFF"
          />
        </Pressable>
      </View>

      {businessLoadError ? (
        <View
          style={[
            styles.businessSummary,
            { flexDirection: 'row', alignItems: 'center' },
          ]}
        >
          <Text style={styles.businessError}>
            Could not load business details: {businessLoadError}
          </Text>
          <Pressable
            style={styles.retryButton}
            onPress={loadBusinesses}
            accessibilityRole="button"
            accessibilityLabel="Retry loading business details"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : selectedBusiness ? (
        <View style={styles.businessSummary}>
          <Text style={styles.businessSummaryTitle}>
            {selectedBusiness.businessName
              ? `Previewing: ${selectedBusiness.businessName}`
              : ''}
          </Text>
          {[
            selectedBusiness.mobile,
            selectedBusiness.email,
            selectedBusiness.website,
            getBusinessAddress(selectedBusiness),
          ]
            .filter(Boolean)
            .map((detail, index) => (
              <Text
                key={`${index}-${detail}`}
                style={styles.businessSummaryDetail}
              >
                {detail}
              </Text>
            ))}
        </View>
      ) : !businessLoading ? (
        <View style={styles.businessSummary}>
          <Text style={styles.businessSummaryTitle}>
            No business profile found
          </Text>
          <Text style={styles.businessSummaryDetail}>
            Add a business profile to show its details in these frame previews.
          </Text>
        </View>
      ) : null}

      {loading || businessLoading ? (
        <View style={styles.loadingFull}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.loadingText}>Loading frames...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {BUSINESS_FRAMES.map(frame => {
            const selected = selectedIds.includes(frame.id);
            return (
              <Pressable
                key={frame.id}
                onPress={() => toggleFrame(frame.id)}
                style={[styles.card, selected && styles.cardSelected]}
              >
                <View style={styles.thumbWrap}>
                  <FrameThumbnail
                    frame={frame}
                    business={selectedBusiness}
                    height={155}
                  />
                  {selected && (
                    <View style={styles.selectedBadge}>
                      <Icon name="checkmark" size={15} color="#FFFFFF" />
                    </View>
                  )}
                </View>
                <Text style={styles.name}>{frame.name}</Text>
                <Text style={styles.subtitle}>
                  {selected ? 'Selected ✓' : 'Tap to select'}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {!loading && !businessLoading && (
        <View style={styles.addMoreRow}>
          <Pressable
            style={styles.addMoreBtn}
            onPress={() => setShowAddPicker(true)}
          >
            <Icon name="add-circle-outline" size={18} color={colors.accent} />
            <Text style={styles.addMoreText}>Add More Frames</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.footerBottom}>
        <Pressable
          style={[
            styles.footerButton,
            savedOnce && styles.footerButtonSaved,
            disabled && styles.disabled,
          ]}
          onPress={saveSelectedFrames}
          disabled={disabled}
        >
          <Icon
            name={savedOnce ? 'checkmark-done' : 'save-outline'}
            size={20}
            color="#FFFFFF"
          />
          <Text style={styles.footerButtonText}>
            {saving
              ? 'Saving frames...'
              : savedOnce
                ? 'Saved ✓'
                : 'Apply Selected Frame'}
          </Text>
        </Pressable>
      </View>

      {/* Add More Frames Modal */}
      {showAddPicker && (
        <View style={StyleSheet.absoluteFill}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' }}
            onPress={() => setShowAddPicker(false)}
          />
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: '78%',
              backgroundColor: colors.card || colors.screen,
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              paddingTop: 12,
              paddingHorizontal: 16,
              paddingBottom: Math.max(insets.bottom, 16),
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <Text
                style={{ fontSize: 16, fontWeight: '900', color: colors.text }}
              >
                Add More Frames
              </Text>
              <Pressable
                onPress={() => setShowAddPicker(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="close" size={18} color={colors.text} />
              </Pressable>
            </View>

            {addableFrames.length === 0 ? (
              <Text style={styles.emptyText}>
                All frames are already selected.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    rowGap: 12,
                    paddingBottom: 8,
                  }}
                >
                  {addableFrames.map(frame => (
                    <Pressable
                      key={frame.id}
                      onPress={() => {
                        addExtraFrame(frame);
                        setShowAddPicker(false);
                      }}
                      style={[styles.card, { width: '48.3%' }]}
                    >
                      <View style={styles.thumbWrap}>
                        <FrameThumbnail
                          frame={frame}
                          business={selectedBusiness}
                          height={155}
                        />
                      </View>
                      <Text style={styles.name}>{frame.name}</Text>
                      <Text style={styles.subtitle}>Tap to add</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      )}
    </View>
  );
}