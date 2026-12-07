/* eslint-disable react-native/no-inline-styles */
import React, { useCallback, useMemo, useState } from 'react';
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

export type FrameStyle =
  | 'classic-ribbon'
  | 'modern-wave'
  | 'split-banner'
  | 'tech-capsule'
  | 'luxury-lines'
  | 'minimal-pill'
  | 'geo-triangles'
  | 'neon-glow'
  | 'gold-accent'
  | 'corporate-box';

export type BusinessFrame = {
  id: string;
  name: string;
  primary: string;   // White background
  secondary: string; // Accent / Dark color
  accent: string;    // Main highlight color
  style: FrameStyle;
};

export type FrameType = {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: number;
  description: string;
};

export const FRAME_TYPES: FrameType[] = [
  { id: 'square-2048', name: 'Square 2048 × 2048', width: 2048, height: 2048, ratio: 1, description: 'High-resolution square post' },
  { id: 'story', name: 'Story', width: 1080, height: 1920, ratio: 9 / 16, description: 'Instagram / WhatsApp story' },
  { id: 'visiting-card', name: 'Visiting Card', width: 1050, height: 600, ratio: 1.75, description: 'Landscape business card · 3.5 × 2 in' },
  { id: 'a4', name: 'A4', width: 2480, height: 3508, ratio: 210 / 297, description: 'Portrait A4 page' },
  { id: 'certificate-horizontal', name: 'Certificate Horizontal', width: 3508, height: 2480, ratio: 297 / 210, description: 'Landscape certificate' },
  { id: 'square-1080', name: 'Square 1080 × 1080', width: 1080, height: 1080, ratio: 1, description: 'Social media square post' },
  { id: 'id-vertical', name: 'ID Card Vertical', width: 638, height: 1016, ratio: 54 / 86, description: 'Vertical identification card' },
  { id: 'id-horizontal', name: 'ID Card Horizontal', width: 1016, height: 638, ratio: 86 / 54, description: 'Horizontal identification card' },
];

export const SAVED_FRAMES_KEY = '@digitalpost_saved_frames';

// ==========================================
// 10 MODERN & ATTRACTIVE FRAME STYLES
// ==========================================
export const BUSINESS_FRAMES: BusinessFrame[] = [
  {
    id: 'classic-ribbon',
    name: 'Classic Ribbon',
    primary: '#FFFFFF',
    secondary: '#111827',
    accent: '#EA580C',
    style: 'classic-ribbon',
  },
  {
    id: 'modern-wave',
    name: 'Modern Wave',
    primary: '#FFFFFF',
    secondary: '#E0F2FE',
    accent: '#0284C7',
    style: 'modern-wave',
  },
  {
    id: 'split-banner',
    name: 'Split Banner',
    primary: '#FFFFFF',
    secondary: '#F3E8FF',
    accent: '#9333EA',
    style: 'split-banner',
  },
  {
    id: 'tech-capsule',
    name: 'Tech Capsule',
    primary: '#FFFFFF',
    secondary: '#F0FDFA',
    accent: '#0D9488',
    style: 'tech-capsule',
  },
  {
    id: 'luxury-lines',
    name: 'Luxury Lines',
    primary: '#FFFFFF',
    secondary: '#FEF3C7',
    accent: '#D97706',
    style: 'luxury-lines',
  },
  {
    id: 'minimal-pill',
    name: 'Minimal Pill',
    primary: '#FFFFFF',
    secondary: '#EEF2FF',
    accent: '#4F46E5',
    style: 'minimal-pill',
  },
  {
    id: 'geo-triangles',
    name: 'Geo Triangles',
    primary: '#FFFFFF',
    secondary: '#D1FAE5',
    accent: '#059669',
    style: 'geo-triangles',
  },
  {
    id: 'neon-glow',
    name: 'Neon Glow',
    primary: '#FFFFFF',
    secondary: '#FFE4E6',
    accent: '#E11D48',
    style: 'neon-glow',
  },
  {
    id: 'gold-accent',
    name: 'Gold Accent',
    primary: '#FFFFFF',
    secondary: '#FFEDD5',
    accent: '#C2410C',
    style: 'gold-accent',
  },
  {
    id: 'corporate-box',
    name: 'Corporate Box',
    primary: '#FFFFFF',
    secondary: '#F1F5F9',
    accent: '#334155',
    style: 'corporate-box',
  },
];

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
    borderWidth: 1,
    borderColor: '#E7ECF2',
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
    card: {
      width: '48.3%', borderWidth: 1.5, borderColor: c.border, borderRadius: 18, padding: 7,
      backgroundColor: c.iconBg, shadowColor: '#182230', shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07, shadowRadius: 9, elevation: 2,
    },
    cardSelected: { borderColor: c.accent, backgroundColor: c.screen, shadowOpacity: 0.13, elevation: 4 },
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
}: {
  frame: BusinessFrame;
  business?: Business | null;
  height?: number;
  transparent?: boolean;
  aspectRatio?: number;
}) {
  const { style, primary, secondary, accent } = frame;

  const logo = business?.logo;
  const companyName = business?.businessName || 'software';
  const mobile = business?.mobile || '+91 98765 43210';
  const email = business?.email || 'info@yourcompany.com';
  const website = business?.website || 'www.yourcompany.com';
  const address = getBusinessAddress(business);

  const textColor = '#1E293B';

  const containerStyle = useMemo(
    () => ({
      height: aspectRatio ? undefined : height,
      aspectRatio,
      backgroundColor: transparent ? 'transparent' : primary,
    }),
    [height, transparent, aspectRatio, primary],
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
          <View style={[thumb.corpBoxWrap, { backgroundColor: secondary }]}>
            <View style={thumb.corpBoxItem}>
              <Icon name="call" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{mobile}</Text>
            </View>
            <View style={thumb.corpBoxItem}>
              <Icon name="mail" size={8} color={accent} />
              <Text style={{ color: accent, fontSize: 7, fontWeight: '700', marginLeft: 4 }}>{email}</Text>
            </View>
          </View>
          {!!address && (
            <View style={thumb.corpAddressRow}>
              <Icon name="location" size={8} color="#475569" />
              <Text style={thumb.corpAddressText} numberOfLines={1}>
                {address}
              </Text>
            </View>
          )}
        </>
      )}

    </View>
  );
}

// ==========================================
// MAIN SCREEN
// ==========================================
export default function FramesScreen({ onBack }: Props) {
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

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadScreenData = async () => {
        setLoading(true);
        setBusinessLoading(true);

        const savedFramesPromise = (async () => {
          try {
            const stored = await AsyncStorage.getItem(SAVED_FRAMES_KEY);
            const saved: BusinessFrame[] = stored ? JSON.parse(stored) : [];

            if (active) {
              const validIds = new Set(BUSINESS_FRAMES.map(frame => frame.id));
              setSelectedIds(saved.map(frame => frame.id).filter(id => validIds.has(id)));
            }
          } catch (error) {
            console.error('Load frames error:', error);
            if (active) setSelectedIds([]);
          } finally {
            if (active) setLoading(false);
          }
        })();

        const businessesPromise = (async () => {
          try {
            const userResponse = await getUser();
            const userId = getLoggedInUserId(userResponse);
            if (!userId) throw new Error('User ID not found.');

            const result = await getBusinesses(userId);
            if (active) {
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
            if (active) setSelectedBusiness(null);
          } finally {
            if (active) setBusinessLoading(false);
          }
        })();

        await Promise.all([savedFramesPromise, businessesPromise]);
      };

      loadScreenData();
      return () => { active = false; };
    }, []),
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
      await AsyncStorage.setItem(SAVED_FRAMES_KEY, JSON.stringify(selectedFrames));
      goBack();
    } catch (error) {
      console.error('Save frames error:', error);
      Alert.alert('Save failed', 'Frames save થઈ શક્યા નથી. ફરી પ્રયાસ કરો.');
    } finally {
      setSaving(false);
    }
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
            <Pressable key={type.id} style={styles.typeCard} onPress={() => setSelectedTypeId(type.id)}>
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

          <View style={styles.countRow}>
            <Text style={styles.countText}>Selected frames</Text>
            <Text style={[styles.countText, styles.countAccent]}>
              {selectedIds.length} / {BUSINESS_FRAMES.length}
            </Text>
          </View>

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
            {saving ? 'Saving frames...' : `Save ${selectedIds.length} Selected Frames`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}