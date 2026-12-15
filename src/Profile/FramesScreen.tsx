/* eslint-disable react-native/no-inline-styles */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Image,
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
import { EXTRA_FRAMES } from './frames/extraFrames';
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

export const FRAME_CATEGORIES: { id: FrameCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'business', label: 'Business' },
  { id: 'social', label: 'Social' },
  { id: 'certification', label: 'Certification' },
  { id: 'business-card', label: 'Business Card' },
];

export const FRAME_TYPES: FrameType[] = [
  { id: 'square-2048', name: 'Square 2048 × 2048', width: 2048, height: 2048, ratio: 1, description: 'High-resolution square post' },
  { id: 'story', name: 'Story', width: 1080, height: 1920, ratio: 9 / 16, description: 'Instagram / WhatsApp story' },
  { id: 'visiting-card', name: 'Visiting Card', width: 1050, height: 600, ratio: 1.75, description: 'Landscape business card · 3.5 × 2 in' },
  { id: 'a4', name: 'A4', width: 2480, height: 3508, ratio: 210 / 297, description: 'Portrait A4 page' },
  { id: 'certificate-horizontal', name: 'Certificate Horizontal', width: 3508, height: 2480, ratio: 297 / 210, description: 'Landscape certificate' },
  { id: 'business-card', name: 'Business Card', width: 1050, height: 600, ratio: 1.75, description: 'Business card templates · 3.5 × 2 in' },
  { id: 'square-1080', name: 'Square 1080 × 1080', width: 1080, height: 1080, ratio: 1, description: 'Social media square post' },
  { id: 'id-vertical', name: 'ID Card Vertical', width: 638, height: 1016, ratio: 54 / 86, description: 'Vertical identification card' },
  { id: 'id-horizontal', name: 'ID Card Horizontal', width: 1016, height: 638, ratio: 86 / 54, description: 'Horizontal identification card' },
];

export const SAVED_FRAMES_KEY = '@digitalpost_saved_frames';
const SAVED_FRAMES_EXTRA_SEED_KEY = '@digitalpost_saved_frames_extra_v2';

// ==========================================
// 10 CLASSIC + 22 ARTISTIC CREATIVE PHOTO FRAME DESIGNS
// ==========================================
const BASE_BUSINESS_FRAMES: BusinessFrame[] = [
  {
    id: 'classic-ribbon',
    name: 'Classic Ribbon',
    category: 'business',
    primary: '#FFFFFF',
    secondary: '#111827',
    accent: '#EA580C',
    style: 'classic-ribbon',
  },
  {
    id: 'modern-wave',
    name: 'Modern Wave',
    category: 'social',
    primary: '#FFFFFF',
    secondary: '#E0F2FE',
    accent: '#0284C7',
    style: 'modern-wave',
  },
  {
    id: 'split-banner',
    name: 'Split Banner',
    category: 'business',
    primary: '#FFFFFF',
    secondary: '#F3E8FF',
    accent: '#9333EA',
    style: 'split-banner',
  },
  {
    id: 'tech-capsule',
    name: 'Tech Capsule',
    category: 'social',
    primary: '#FFFFFF',
    secondary: '#F0FDFA',
    accent: '#0D9488',
    style: 'tech-capsule',
  },
  {
    id: 'luxury-lines',
    name: 'Luxury Lines',
    category: 'business',
    primary: '#FFFFFF',
    secondary: '#FEF3C7',
    accent: '#D97706',
    style: 'luxury-lines',
  },
  {
    id: 'minimal-pill',
    name: 'Minimal Pill',
    category: 'social',
    primary: '#FFFFFF',
    secondary: '#EEF2FF',
    accent: '#4F46E5',
    style: 'minimal-pill',
  },
  {
    id: 'geo-triangles',
    name: 'Geo Triangles',
    category: 'social',
    primary: '#FFFFFF',
    secondary: '#D1FAE5',
    accent: '#059669',
    style: 'geo-triangles',
  },
  {
    id: 'neon-glow',
    name: 'Neon Glow',
    category: 'social',
    primary: '#FFFFFF',
    secondary: '#FFE4E6',
    accent: '#E11D48',
    style: 'neon-glow',
  },
  {
    id: 'gold-accent',
    name: 'Gold Accent',
    category: 'business',
    primary: '#FFFFFF',
    secondary: '#FFEDD5',
    accent: '#C2410C',
    style: 'gold-accent',
  },
  {
    id: 'corporate-box',
    name: 'Corporate Box',
    category: 'business',
    primary: '#FFFFFF',
    secondary: '#F1F5F9',
    accent: '#334155',
    style: 'corporate-box',
  },
];

export const BUSINESS_FRAMES: BusinessFrame[] = [
  ...BASE_BUSINESS_FRAMES,
  ...EXTRA_FRAMES,
];

export async function resolveSavedFrames(): Promise<BusinessFrame[]> {
  try {
    const [stored, extraSeeded] = await Promise.all([
      AsyncStorage.getItem(SAVED_FRAMES_KEY),
      AsyncStorage.getItem(SAVED_FRAMES_EXTRA_SEED_KEY),
    ]);

    if (!stored) {
      await Promise.all([
        AsyncStorage.setItem(SAVED_FRAMES_KEY, JSON.stringify(BUSINESS_FRAMES)),
        AsyncStorage.setItem(SAVED_FRAMES_EXTRA_SEED_KEY, '1'),
      ]);
      return BUSINESS_FRAMES;
    }

    const parsed: unknown = JSON.parse(stored);
    const savedIds = Array.isArray(parsed)
      ? parsed.map((item: { id?: string } | null) => item?.id).filter((id): id is string => Boolean(id))
      : [];

    if (!extraSeeded) {
      const mergedIds = new Set<string>([
        ...savedIds,
        ...EXTRA_FRAMES.map(frame => frame.id),
      ]);
      const mergedFrames = BUSINESS_FRAMES.filter(frame => mergedIds.has(frame.id));
      await Promise.all([
        AsyncStorage.setItem(SAVED_FRAMES_KEY, JSON.stringify(mergedFrames)),
        AsyncStorage.setItem(SAVED_FRAMES_EXTRA_SEED_KEY, '1'),
      ]);
      return mergedFrames;
    }

    const idSet = new Set(savedIds);
    return BUSINESS_FRAMES.filter(frame => idSet.has(frame.id));
  } catch {
    return BUSINESS_FRAMES;
  }
}

type Props = {
  onBack?: () => void;
};

/**
 * Returns the business address as a single line.
 * Works when the address is a plain string or an object with parts
 * (line1, street, area, city, state, pincode, etc.).
 */
const getBusinessAddress = (business?: Business | null): string => {
  const raw: any = business ?? {};
  const value =
    raw.address ?? raw.businessAddress ?? raw.location ?? raw.officeAddress;

  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value.trim();
  }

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

  // Shared Layout Elements
  header: {
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    zIndex: 10,
  },
  headerCenter: { justifyContent: 'center' },
  headerRight: { justifyContent: 'flex-end' },

  logo: {
    width: 30, height: 30, borderRadius: 6, marginRight: 8, backgroundColor: '#FFF',
  },
  logoPlaceholder: {
    width: 30, height: 30, alignItems: 'center', justifyContent: 'center',
    marginRight: 8, borderRadius: 6, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0',
  },
  companyName: {
    flexShrink: 1, minWidth: 0, fontSize: 11, letterSpacing: 0.2,
    fontWeight: '800', textTransform: 'uppercase',
  },

  centerSpacer: { flex: 1 },

  // 1. Classic Ribbon
  footerClassic: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
  },
  darkBar: {
    backgroundColor: '#1E293B', flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 12, paddingVertical: 5,
    borderTopLeftRadius: 16, borderTopRightRadius: 16, marginHorizontal: 8,
  },
  darkBarText: { color: '#FFFFFF', fontSize: 7.5, fontWeight: '700' },
  orangePill: {
    backgroundColor: '#EA580C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 4, paddingHorizontal: 10, marginHorizontal: 16, marginTop: -2,
    borderBottomLeftRadius: 8, borderBottomRightRadius: 8,
  },
  classicAddressBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F8FAFC', paddingVertical: 6, paddingHorizontal: 8,
    borderTopWidth: 1, borderTopColor: '#E2E8F0',
  },
  classicAddressText: {
    color: '#475569', fontSize: 7, fontWeight: '600', marginLeft: 4, flexShrink: 1, textAlign: 'center',
  },

  // 2. Modern Wave
  waveFooter: {
    backgroundColor: '#0284C7', paddingHorizontal: 10, paddingVertical: 8,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  wavePill: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10,
  },

  // 3. Split Banner
  splitWrap: { flexDirection: 'row', height: 36 },
  splitLeft: {
    flex: 1, backgroundColor: '#9333EA', borderTopRightRadius: 20,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 6,
  },
  splitRight: {
    flex: 1, backgroundColor: '#F3E8FF',
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 6,
  },

  // 4. Tech Capsule
  techCapsuleWrap: { paddingHorizontal: 10, paddingBottom: 8, flexDirection: 'row', justifyContent: 'center', gap: 4 },
  techPill: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1, borderColor: '#0D9488',
  },

  // 5. Luxury Lines
  luxuryWrap: {
    borderTopWidth: 2, borderTopColor: '#D97706', paddingVertical: 6, paddingHorizontal: 8,
    flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#FFF',
  },
  luxuryItem: { alignItems: 'center', justifyContent: 'center' },

  // 6. Minimal Pill
  minPillWrap: {
    flexDirection: 'row', justifyContent: 'center', gap: 4, paddingBottom: 8,
  },
  minPill: {
    backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#C7D2FE',
  },

  // 7. Geo Triangles
  geoWrap: {
    backgroundColor: '#059669', paddingVertical: 6, paddingHorizontal: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },

  // 8. Neon Glow
  neonWrap: {
    paddingBottom: 6, paddingHorizontal: 8, flexDirection: 'row', justifyContent: 'center', gap: 4,
  },
  neonPill: {
    backgroundColor: '#FFF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#E11D48', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3,
    borderWidth: 1, borderColor: '#FFE4E6',
  },

  // 9. Gold Accent
  goldWrap: {
    backgroundColor: '#FFEDD5', paddingHorizontal: 10, paddingVertical: 6,
    flexDirection: 'row', justifyContent: 'space-between',
    borderTopLeftRadius: 10, borderTopRightRadius: 10,
  },

  // 10. Corporate Box
  corpBoxWrap: {
    backgroundColor: '#F8FAFC', borderTopWidth: 1, borderTopColor: '#E2E8F0',
    paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  corpBoxItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4, borderWidth: 1, borderColor: '#E2E8F0',
  },
  corpAddressRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 8, paddingBottom: 6, backgroundColor: '#F8FAFC',
  },
  corpAddressText: {
    color: '#475569', fontSize: 6.5, fontWeight: '600', marginLeft: 4, flexShrink: 1, textAlign: 'center',
  },
  artisticSamplePhoto: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.25,
  },
  certRibbonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderTopWidth: 1.2,
  },
  execFooter: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1.2,
  },
  diagFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopLeftRadius: 16,
  },
});

function makeStyles(c: ThemeColors, top: number, bottom: number) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.screen },
    header: {
      paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 14,
      flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    back: {
      width: 42, height: 42, borderRadius: 14, borderWidth: 1,
      borderColor: c.border, backgroundColor: c.iconBg, alignItems: 'center', justifyContent: 'center',
    },
    headingWrap: { flex: 1 },
    eyebrow: { fontSize: 10, letterSpacing: 1, fontWeight: '800', color: c.accent },
    heading: { marginTop: 3, fontSize: 23, fontWeight: '900', color: c.text },
    saveTop: {
      backgroundColor: c.accent, borderRadius: 12, minHeight: 42,
      paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    },
    saveTopText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
    disabled: { opacity: 0.6 },
    intro: { paddingHorizontal: 16, paddingBottom: 12, color: c.subText, fontSize: 13, lineHeight: 19 },
    countRow: {
      marginHorizontal: 16, marginBottom: 12, borderRadius: 14, backgroundColor: c.iconBg,
      borderWidth: 1, borderColor: c.border, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    countText: { color: c.text, fontWeight: '800', fontSize: 12 },
    countAccent: { color: c.accent },
    businessSummary: {
      marginHorizontal: 16, marginBottom: 12, borderRadius: 14, backgroundColor: c.iconBg,
      borderWidth: 1, borderColor: c.border, padding: 12,
    },
    businessSummaryTitle: { color: c.text, fontSize: 13, fontWeight: '800' },
    businessSummaryDetail: { color: c.subText, fontSize: 11, marginTop: 4 },
    businessError: { color: c.danger, fontSize: 12, flex: 1, marginRight: 8 },
    retryButton: { paddingHorizontal: 10, paddingVertical: 6 },
    retryButtonText: { color: c.accent, fontSize: 12, fontWeight: '800' },
    loadingFull: { flex: 1, justifyContent: 'center' },
    loadingText: { color: c.subText, fontSize: 13, textAlign: 'center', paddingVertical: 8 },
    scroll: { flex: 1 },
    grid: { paddingHorizontal: 16, paddingBottom: 24, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 13 },
    typeGrid: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 28, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 13 },
    typeCard: {
      width: '48.3%', borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 10,
      backgroundColor: c.iconBg, shadowColor: '#182230', shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    typePreviewArea: { height: 128, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: c.screen, padding: 8, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
    typePreview: { width: '78%', maxHeight: 112, borderWidth: 1, borderColor: '#E1E4EC', borderRadius: 7, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', shadowColor: '#172033', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4, elevation: 2 },
    typePreviewTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 5 },
    typePreviewLine: { width: '62%', height: 3, borderRadius: 2, marginTop: 4 },
    typePreviewLineShort: { width: '42%', height: 3, borderRadius: 2, marginTop: 4 },
    typePreviewBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 5 },
    typeName: { color: c.text, fontSize: 12, fontWeight: '800', marginTop: 9 },
    typeDescription: { color: c.subText, fontSize: 10, marginTop: 4, minHeight: 28 },
    typeDimensions: { color: c.accent, fontSize: 10, fontWeight: '800', marginTop: 5 },
    typeToolbar: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 },
    changeTypeButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 6 },
    changeTypeText: { color: c.accent, fontSize: 12, fontWeight: '800' },
    typeSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
    typeSummaryTitle: { color: c.text, fontSize: 14, fontWeight: '800', flex: 1 },
    typeSummarySize: { color: c.subText, fontSize: 10, marginLeft: 8 },
    categoryScroll: { flexGrow: 0, marginBottom: 10 },
    categoryRow: { paddingHorizontal: 16, gap: 8, flexDirection: 'row', alignItems: 'center' },
    categoryChip: {
      paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18,
      borderWidth: 1, borderColor: c.border, backgroundColor: c.iconBg,
    },
    categoryChipActive: { borderColor: c.accent, backgroundColor: '#EDE9FE' },
    categoryChipText: { color: c.text, fontSize: 12, fontWeight: '700' },
    categoryChipTextActive: { color: c.accent, fontWeight: '800' },
    card: {
      width: '48.3%', borderWidth: 0, borderRadius: 18, padding: 7,
      backgroundColor: c.iconBg, shadowColor: '#182230', shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07, shadowRadius: 9, elevation: 2,
    },
    cardSelected: { borderWidth: 2, borderColor: c.accent, backgroundColor: c.screen, shadowOpacity: 0.13, elevation: 4 },
    thumbWrap: { position: 'relative' },
    selectedBadge: {
      position: 'absolute', top: 5, right: 5, width: 23, height: 23, borderRadius: 12,
      backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF',
    },
    name: { color: c.text, fontWeight: '800', fontSize: 12, marginTop: 8, marginHorizontal: 3 },
    subtitle: { color: c.subText, fontSize: 10, marginTop: 3, marginHorizontal: 3, marginBottom: 3 },
    footerBottom: { borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(bottom, 10), backgroundColor: c.screen },
    footerButton: { minHeight: 50, borderRadius: 15, backgroundColor: c.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    footerButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
    emptyText: { color: c.subText, fontSize: 13, textAlign: 'center', paddingVertical: 24 },
  });
}

function getLoggedInUserId(response: any): string {
  const candidates = [
    response?.user?._id, response?.user?.id, response?.user?.userId,
    response?.data?.user?._id, response?.data?.user?.id, response?.data?.user?.userId,
    response?.data?._id, response?.data?.id, response?.data?.userId,
    response?._id, response?.id, response?.userId,
  ];
  const userId = candidates.find(v => typeof v === 'string' && v.trim().length > 0);
  return userId ? String(userId) : '';
}

// ==========================================
// FRAME THUMBNAIL COMPONENT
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
  const {
    style,
    primary,
    secondary,
    accent,
    variant,
    cornerShape,
  } = frame;

  const isDark = variant === 'dark';
  const logo = business?.logo;
  const companyName = business?.businessName || 'Your Business';
  const mobile = business?.mobile || '';
  const email = business?.email || '';
  const website = business?.website || '';
  const address = getBusinessAddress(business);

  const textColor = isDark ? '#F8FAFC' : '#1E293B';
  const resolvedRadius =
    cornerShape === 'sharp' ? 4 : cornerShape === 'pill' ? 18 : 12;

  const containerStyle = useMemo(
    () => ({
      height: aspectRatio ? undefined : height,
      aspectRatio,
      backgroundColor: transparent ? 'transparent' : primary,
      borderRadius: resolvedRadius,
      borderWidth: 0,
    }),
    [height, transparent, aspectRatio, primary, resolvedRadius],
  );

  const renderHeader = (align: 'left' | 'center' | 'right' = 'left', isTag = false) => {
    const isCenter = align === 'center';
    const isRight = align === 'right';

    return (
      <View style={[
        thumb.header,
        isCenter && thumb.headerCenter,
        isRight && thumb.headerRight,
        isTag && { alignSelf: 'center', backgroundColor: secondary, paddingHorizontal: 20, borderRadius: 8, marginTop: 10 },
      ]}>
        {logo ? (
          <Image source={{ uri: logo }} style={[thumb.logo, { marginRight: isRight ? 0 : 8, marginLeft: isRight ? 8 : 0 }]} resizeMode="contain" />
        ) : (
          <View style={[thumb.logoPlaceholder, { marginRight: isRight ? 0 : 8, marginLeft: isRight ? 8 : 0 }]}>
            <Icon name="business" size={16} color={accent} />
          </View>
        )}
        <Text style={[thumb.companyName, { color: textColor }]} numberOfLines={1}>
          {companyName}
        </Text>
      </View>
    );
  };

  return (
    <View style={[thumb.container, containerStyle]}>
      {frame.artisticLayout && !transparent && (
        <View style={[thumb.artisticSamplePhoto, { backgroundColor: accent }]}>
          <Icon name="image-outline" size={34} color={isDark ? '#FFFFFF' : primary} />
        </View>
      )}
      {frame.artisticLayout && (
        <ArtisticFrameCanvas frame={frame} posterUri={posterUri} isThumbnail />
      )}

      {/* 1. CLASSIC RIBBON */}
      {style === 'classic-ribbon' && (
        <>
          {renderHeader('left')}
          <View style={thumb.centerSpacer} />

          <View style={thumb.footerClassic}>
            <View style={[thumb.darkBar, { backgroundColor: secondary }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="call" size={8} color="#FFF" />
                <Text style={[thumb.darkBarText, { marginLeft: 4 }]}>{mobile}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={thumb.darkBarText}>{email}</Text>
                <Icon name="mail" size={8} color="#FFF" style={{ marginLeft: 4 }} />
              </View>
            </View>

            <View style={[thumb.orangePill, { backgroundColor: accent }]}>
              <Icon name="globe" size={8} color="#FFF" />
              <Text style={[thumb.darkBarText, { marginLeft: 4 }]}>{website}</Text>
            </View>

            {!!address && (
              <View style={thumb.classicAddressBar}>
                <Icon name="location" size={8} color="#475569" />
                <Text style={thumb.classicAddressText} numberOfLines={2}>
                  {address}
                </Text>
              </View>
            )}
          </View>
        </>
      )}

      {/* 2. MODERN WAVE */}
      {style === 'modern-wave' && (
        <>
          {renderHeader('right')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.waveFooter, { backgroundColor: accent }]}>
            <View style={thumb.wavePill}>
              <Icon name="call" size={8} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 7, fontWeight: '700', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={thumb.wavePill}>
              <Icon name="mail" size={8} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 7, fontWeight: '700', marginLeft: 3 }}>{email}</Text>
            </View>
          </View>
        </>
      )}

      {/* 3. SPLIT BANNER */}
      {style === 'split-banner' && (
        <>
          {renderHeader('center')}
          <View style={thumb.centerSpacer} />
          <View style={thumb.splitWrap}>
            <View style={[thumb.splitLeft, { backgroundColor: accent }]}>
              <Icon name="call" size={8} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={[thumb.splitRight, { backgroundColor: secondary }]}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {/* 4. TECH CAPSULE */}
      {style === 'tech-capsule' && (
        <>
          {renderHeader('left')}
          <View style={thumb.centerSpacer} />
          <View style={thumb.techCapsuleWrap}>
            <View style={[thumb.techPill, { borderColor: accent }]}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={[thumb.techPill, { borderColor: accent }]}>
              <Icon name="mail" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 3 }}>{email}</Text>
            </View>
            <View style={[thumb.techPill, { borderColor: accent }]}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 3 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {/* 5. LUXURY LINES */}
      {style === 'luxury-lines' && (
        <>
          {renderHeader('center')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.luxuryWrap, { borderTopColor: accent }]}>
            <View style={thumb.luxuryItem}>
              <Icon name="call" size={10} color={accent} />
              <Text style={{ color: accent, fontSize: 6, marginTop: 2, fontWeight: '700' }}>{mobile}</Text>
            </View>
            <View style={thumb.luxuryItem}>
              <Icon name="globe" size={10} color={accent} />
              <Text style={{ color: accent, fontSize: 6, marginTop: 2, fontWeight: '700' }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {/* 6. MINIMAL PILL */}
      {style === 'minimal-pill' && (
        <>
          {renderHeader('left')}
          <View style={thumb.centerSpacer} />
          <View style={thumb.minPillWrap}>
            <View style={[thumb.minPill, { backgroundColor: secondary, borderColor: accent }]}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={[thumb.minPill, { backgroundColor: secondary, borderColor: accent }]}>
              <Icon name="mail" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{email}</Text>
            </View>
          </View>
        </>
      )}

      {/* 7. GEO TRIANGLES */}
      {style === 'geo-triangles' && (
        <>
          {renderHeader('right')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.geoWrap, { backgroundColor: accent }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="call" size={8} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="mail" size={8} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{email}</Text>
            </View>
          </View>
        </>
      )}

      {/* 8. NEON GLOW */}
      {style === 'neon-glow' && (
        <>
          {renderHeader('center')}
          <View style={thumb.centerSpacer} />
          <View style={thumb.neonWrap}>
            <View style={[thumb.neonPill, { borderColor: secondary }]}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: '#333', fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={[thumb.neonPill, { borderColor: secondary }]}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: '#333', fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {/* 9. GOLD ACCENT */}
      {style === 'gold-accent' && (
        <>
          {renderHeader('left')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.goldWrap, { backgroundColor: secondary }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 4 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {/* 10. CORPORATE BOX */}
      {style === 'corporate-box' && (
        <>
          {renderHeader('center')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.corpBoxWrap, { backgroundColor: secondary, borderTopColor: accent }]}>
            <View style={[thumb.corpBoxItem, { backgroundColor: isDark ? '#18181B' : '#FFF', borderColor: accent }]}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: isDark ? '#F8FAFC' : accent, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={[thumb.corpBoxItem, { backgroundColor: isDark ? '#18181B' : '#FFF', borderColor: accent }]}>
              <Icon name="mail" size={8} color={accent} />
              <Text style={{ color: isDark ? '#F8FAFC' : accent, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{email}</Text>
            </View>
          </View>
          {!!address && (
            <View style={[thumb.corpAddressRow, { backgroundColor: secondary }]}>
              <Icon name="location" size={8} color={isDark ? '#CBD5E1' : '#475569'} />
              <Text style={[thumb.corpAddressText, { color: isDark ? '#E2E8F0' : '#475569' }]} numberOfLines={1}>
                {address}
              </Text>
            </View>
          )}
        </>
      )}

      {/* 11-15. ARTISTIC FOOTER STYLES */}
      {(style === 'certificate-seal' || style === 'bordered-classic') && (
        <>
          {renderHeader('center')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.certRibbonRow, { backgroundColor: secondary, borderTopColor: accent }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {style === 'card-executive' && (
        <>
          {renderHeader('left')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.execFooter, { backgroundColor: secondary, borderTopColor: accent }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: textColor, fontSize: 7, fontWeight: '800', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="mail" size={8} color={accent} />
              <Text style={{ color: textColor, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{email}</Text>
            </View>
          </View>
        </>
      )}

      {style === 'card-diagonal' && (
        <>
          {renderHeader('right')}
          <View style={thumb.centerSpacer} />
          <View style={[thumb.diagFooter, { backgroundColor: accent }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="call" size={8} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 7, fontWeight: '800', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="globe" size={8} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 7, fontWeight: '800', marginLeft: 4 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

      {style === 'corner-accent' && (
        <>
          {renderHeader('right')}
          <View style={thumb.centerSpacer} />
          <View style={thumb.minPillWrap}>
            <View style={[thumb.minPill, { backgroundColor: secondary, borderColor: accent }]}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{mobile}</Text>
            </View>
            <View style={[thumb.minPill, { backgroundColor: secondary, borderColor: accent }]}>
              <Icon name="globe" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '800', marginLeft: 3 }}>{website}</Text>
            </View>
          </View>
        </>
      )}

    </View>
  );
}

// ==========================================
// MAIN SCREEN
// ==========================================
export default function FramesScreen({
  onBack,
  onSelectFrames,
}: Props & { onSelectFrames?: (frames: BusinessFrame[]) => void }) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () => makeStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const selectedType = FRAME_TYPES.find(item => item.id === selectedTypeId) ?? null;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [businessLoading, setBusinessLoading] = useState(true);
  const [businessLoadError, setBusinessLoadError] = useState<string | null>(null);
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

      const savedFramesPromise = (async () => {
        try {
          await resolveSavedFrames();
          if (screenIsActive.current) {
            setSelectedIds([]);
          }
        } catch (error) {
          console.error('Load frames error:', error);
          if (screenIsActive.current) setSelectedIds([]);
        } finally {
          if (screenIsActive.current) setLoading(false);
        }
      })();

      Promise.all([savedFramesPromise, loadBusinesses()]).catch(error => {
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
      current.includes(id) ? current.filter(item => item !== id) : [...current, id],
    );
  };

  const goBack = () => {
    if (onBack) onBack();
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Profile');
  };

  const saveFramesAndReturn = async () => {
    if (saving) return;

    if (!selectedTypeId) {
      Alert.alert('Choose frame type', 'Please choose a frame type first.');
      return;
    }

    if (selectedIds.length === 0) {
      Alert.alert('No frames selected', 'Please select at least one frame before saving.');
      return;
    }

    setSaving(true);

    try {
      const selectedFrames = BUSINESS_FRAMES.filter(frame => selectedIds.includes(frame.id));
      const existingSaved = await resolveSavedFrames();
      const mergedFrames = [
        ...selectedFrames,
        ...existingSaved.filter(existing => !selectedFrames.some(sel => sel.id === existing.id)),
      ];
      await AsyncStorage.setItem(SAVED_FRAMES_KEY, JSON.stringify(mergedFrames));
      onSelectFrames?.(selectedFrames);
      goBack();
    } catch (error) {
      console.error('Save frames error:', error);
      Alert.alert('Save failed', 'Frames save થઈ શક્યા નથી. ફરી પ્રયાસ કરો.');
    } finally {
      setSaving(false);
    }
  };

  const selectFrameType = (typeId: string) => {
    setSelectedTypeId(typeId);
  };

  const disabled = saving || loading;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={goBack} accessibilityLabel="Go back">
          <Icon name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.headingWrap}>
          <Text style={styles.eyebrow}>DIGITALPOST • BUSINESS FRAMES</Text>
          <Text style={styles.heading}>Choose Frames</Text>
        </View>

        <Pressable style={[styles.saveTop, disabled && styles.disabled]} onPress={saveFramesAndReturn} disabled={disabled}>
          <Text style={styles.saveTopText}>{saving ? 'SAVING...' : 'SAVE'}</Text>
          <Icon name="checkmark" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      <Text style={styles.intro}>
        {selectedType
          ? `Choose a design for ${selectedType.name}. Preview ratio: ${selectedType.width} × ${selectedType.height}.`
          : 'First choose the type and size of frame you want to create.'}
      </Text>

      {!selectedType ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.typeGrid} showsVerticalScrollIndicator={false}>
          {FRAME_TYPES.map(type => (
            <Pressable key={type.id} style={styles.typeCard} onPress={() => selectFrameType(type.id)}>
              <View style={styles.typePreviewArea}>
                <View style={[styles.typePreview, { aspectRatio: type.ratio, backgroundColor: '#FFFFFF' }]}>
                  <View style={[styles.typePreviewTop, { backgroundColor: colors.accent }]} />
                  <View style={[styles.typePreviewLine, { backgroundColor: '#D8D9E5' }]} />
                  <View style={[styles.typePreviewLineShort, { backgroundColor: '#D8D9E5' }]} />
                  <View style={[styles.typePreviewBottom, { backgroundColor: colors.accent }]} />
                </View>
              </View>
              <Text style={styles.typeName}>{type.name}</Text>
              <Text style={styles.typeDescription}>{type.description}</Text>
              <Text style={styles.typeDimensions}>{type.width} × {type.height} px</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <>
          <View style={styles.typeToolbar}>
            <Pressable style={styles.changeTypeButton} onPress={() => setSelectedTypeId(null)}>
              <Icon name="chevron-back" size={17} color={colors.accent} />
              <Text style={styles.changeTypeText}>All frame types</Text>
            </Pressable>
            <View style={styles.typeSummary}>
              <Text style={styles.typeSummaryTitle}>{selectedType.name}</Text>
              <Text style={styles.typeSummarySize}>{selectedType.width} × {selectedType.height} px</Text>
            </View>
          </View>

          {businessLoadError ? (
            <View style={[styles.businessSummary, { flexDirection: 'row', alignItems: 'center' }]}>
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
                Previewing: {selectedBusiness.businessName || 'Your Business'}
              </Text>
              {[selectedBusiness.mobile, selectedBusiness.email, selectedBusiness.website, getBusinessAddress(selectedBusiness)]
                .filter(Boolean)
                .map((detail, index) => (
                  <Text key={`${index}-${detail}`} style={styles.businessSummaryDetail}>
                    {detail}
                  </Text>
                ))}
            </View>
          ) : !businessLoading ? (
            <View style={styles.businessSummary}>
              <Text style={styles.businessSummaryTitle}>No business profile found</Text>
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
            <ScrollView style={styles.scroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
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
                        aspectRatio={selectedType.ratio}
                      />
                      {selected && (
                        <View style={styles.selectedBadge}>
                          <Icon name="checkmark" size={15} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                    <Text style={styles.name}>{frame.name}</Text>
                    <Text style={styles.subtitle}>{selected ? 'Selected ✓' : 'Tap to select'}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </>
      )}

      <View style={styles.footerBottom}>
        <Pressable style={[styles.footerButton, disabled && styles.disabled]} onPress={saveFramesAndReturn} disabled={disabled}>
          <Icon name="save-outline" size={20} color="#FFFFFF" />
          <Text style={styles.footerButtonText}>
            {saving ? 'Saving frames...' : 'Apply Selected Frame'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
