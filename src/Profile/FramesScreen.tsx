
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  PanResponder,
  useWindowDimensions,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, {
  G,
  Rect,
  Path,
  Circle,
  Polygon,
  Line,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { getBusinesses, getActiveBusiness } from '../api/business';
import { getUser } from '../api/auth';
import type { Business } from '../Profile/BusinessDetailsScreen';

export type FrameCategory =
  | 'business'
  | 'social'
  | 'certification'
  | 'business-card';

export type FrameCategoryFilter = 'all' | FrameCategory;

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
  | 'corporate-box'
  | 'certificate-seal'
  | 'card-executive'
  | 'card-diagonal'
  | 'bordered-classic'
  | 'corner-accent';

export type ArtisticLayout =
  | 'polaroid-tilt'
  | 'royal-jharokha'
  | 'circle-medallion'
  | 'hexagon-prism'
  | 'filmstrip-cinema'
  | 'diagonal-magazine'
  | 'botanical-arch'
  | 'split-duo-collage'
  | 'scallop-postcard'
  | 'diamond-spotlight'
  | 'wave-horizon'
  | 'shield-crest'
  | 'ticket-stub'
  | 'torn-paper-art'
  | 'mandala-corner'
  | 'oval-cameo'
  | 'neon-cyber-hud'
  | 'sunburst-halo'
  | 'ribbon-scroll'
  | 'triptych-window'
  | 'heart-celebration'
  | 'retro-browser'
  | 'custom-designer'
  | 'canvas-studio';

export type FrameVariant = 'light' | 'dark';
export type FrameCornerShape = 'rounded' | 'sharp' | 'pill';

export type CustomFooterStyle =
  | 'bar'
  | 'ribbon'
  | 'wave'
  | 'split'
  | 'pill'
  | 'double'
  | 'chevron';

export type CustomFrameConfig = {
  footerStyle: CustomFooterStyle;
  borderWidth: number;
  textColor: string;
  logoPosition: 'top-left' | 'top-right' | 'none';
  titlePosition: 'top-right' | 'top-left' | 'none';
  showPhone: boolean;
  showEmail: boolean;
  showAddress: boolean;
  customBrandTitle?: string;
  customPhone?: string;
  customEmail?: string;
  customAddress?: string;
};

export type CanvasBorderStyle =
  | 'none'
  | 'solid'
  | 'double'
  | 'triple'
  | 'dashed'
  | 'dotted'
  | 'corners'
  | 'ornate'
  | 'dual-tone'
  | 'glow'
  | 'royal-arch'
  | 'diamond-corners'
  | 'tech-hud'
  | 'ribbon-edge';

export type CanvasIconName =
  | 'phone'
  | 'mail'
  | 'location'
  | 'globe'
  | 'star'
  | 'heart';

export type CanvasElementType =
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'ribbon'
  | 'wave'
  | 'line'
  | 'icon'
  | 'text'
  | 'brandTitle'
  | 'phone'
  | 'email'
  | 'address'
  | 'logo';

export type CanvasElement = {
  id: string;
  type: CanvasElementType;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  strokeColor?: string;
  strokeWidth?: number;
  radius?: number;
  opacity?: number;
  rotation?: number;
  fontSize?: number;
  bold?: boolean;
  align?: 'start' | 'middle' | 'end';
  text?: string;
  iconName?: CanvasIconName;
};

export type CanvasBorderConfig = {
  style: CanvasBorderStyle;
  color: string;
  secondaryColor: string;
  width: number;
  inset: number;
};

export type CanvasFrameConfig = {
  border: CanvasBorderConfig;
  elements: CanvasElement[];
};

export type BusinessFrame = {
  id: string;
  name: string;
  category?: FrameCategory;
  primary: string;
  secondary: string;
  accent: string;
  style: FrameStyle;
  artisticLayout?: ArtisticLayout | string;
  variant?: FrameVariant;
  cornerShape?: FrameCornerShape;
  isCustom?: boolean;
  customConfig?: CustomFrameConfig;
  canvasConfig?: CanvasFrameConfig;
};

export type FrameType = {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: number;
  description: string;
};

export type EditableFrameField = 'phone' | 'email' | 'address' | 'brandTitle';
export type FrameFieldKey = 'logo' | EditableFrameField;

export type FrameFieldSlot = {
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  color: string;
  align: 'start' | 'middle' | 'end';
  bold?: boolean;
  hidden?: boolean;
};

export type FrameLayoutOverrides = Partial<
  Record<FrameFieldKey, Partial<FrameFieldSlot>>
>;

export type ArtisticFrameProps = {
  frame: BusinessFrame;
  posterUri?: string | null;
  isThumbnail?: boolean;
  phone?: string;
  email?: string;
  address?: string;
  website?: string;
  brandTitle?: string;
  logoUri?: string | null;
  hideFrameBorder?: boolean;
  onSelectField?: (field: EditableFrameField) => void;
  layoutOverrides?: FrameLayoutOverrides;
};

const SECONDARY_TITLE_LAYOUTS = new Set([
  'business-modern-09',
  'business-modern-10',
  'business-yellow-blue-footer',
  'business-blue-contact',
  'business-teal-geometric',
  'business-purple-gold',
  'business-cyan-navy',
  'business-maroon-gold',
  'business-indigo-coral',
  'business-emerald-pill',
  'business-sky-tab',
  'business-violet-silver',
  'business-forest-lime',
  'business-steel-orange',
  'business-crimson-chevron',
  'business-navy-diamond',
  'business-olive-classic',
]);

export function getDefaultFrameSlots(
  frame: BusinessFrame,
): Record<FrameFieldKey, FrameFieldSlot> {
  const layout = (frame.artisticLayout || '') as string;
  const secondary = frame.secondary || '#1E293B';
  const accent = frame.accent || '#DC2626';

  if (layout === 'canvas-studio' && frame.canvasConfig) {
    const findEl = (t: CanvasElementType) =>
      frame.canvasConfig!.elements.find(el => el.type === t);
    const lEl = findEl('logo');
    const tEl = findEl('brandTitle');
    const pEl = findEl('phone');
    const eEl = findEl('email');
    const aEl = findEl('address');

    return {
      logo: lEl
        ? { x: lEl.x, y: lEl.y, w: lEl.w, h: lEl.h, fontSize: 4, color: '#FFFFFF', align: 'start' }
        : { x: 3, y: 2, w: 24, h: 18, fontSize: 4, color: '#FFFFFF', align: 'start', hidden: true },
      brandTitle: tEl
        ? { x: tEl.x, y: tEl.y, w: tEl.w, h: tEl.h, fontSize: tEl.fontSize ?? 4.2, color: tEl.color, align: tEl.align ?? 'end', bold: tEl.bold !== false }
        : { x: 45, y: 5, w: 50, h: 6, fontSize: 4.2, color: accent, align: 'end', bold: true, hidden: true },
      phone: pEl
        ? { x: pEl.x, y: pEl.y, w: pEl.w, h: pEl.h, fontSize: pEl.fontSize ?? 2.6, color: pEl.color, align: pEl.align ?? 'middle', bold: pEl.bold !== false }
        : { x: 4, y: 88, w: 44, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'start', bold: true, hidden: true },
      email: eEl
        ? { x: eEl.x, y: eEl.y, w: eEl.w, h: eEl.h, fontSize: eEl.fontSize ?? 2.5, color: eEl.color, align: eEl.align ?? 'middle', bold: eEl.bold !== false }
        : { x: 52, y: 88, w: 44, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'end', bold: false, hidden: true },
      address: aEl
        ? { x: aEl.x, y: aEl.y, w: aEl.w, h: aEl.h, fontSize: aEl.fontSize ?? 2.5, color: aEl.color, align: aEl.align ?? 'middle', bold: aEl.bold !== false }
        : { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true, hidden: true },
    };
  }

  const titleColor = SECONDARY_TITLE_LAYOUTS.has(layout) ? secondary : accent;
  const base: Record<FrameFieldKey, FrameFieldSlot> = {
    logo: { x: 3, y: 2, w: 24, h: 18, fontSize: 4, color: '#FFFFFF', align: 'start' },
    brandTitle: { x: 45, y: 5, w: 50, h: 6.5, fontSize: 4.2, color: titleColor, align: 'end', bold: true },
    phone: { x: 4, y: 88.5, w: 44, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'start', bold: true },
    email: { x: 52, y: 88.5, w: 44, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'end', bold: false },
    address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
  };

  switch (layout) {
    case 'business-red-diagonal':
      return {
        ...base,
        email: { x: 10, y: 93.5, w: 44, h: 5, fontSize: 2.7, color: '#FFFFFF', align: 'middle', bold: false },
        phone: { x: 58, y: 93.5, w: 34, h: 5, fontSize: 2.7, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 85, w: 80, h: 5, fontSize: 2.4, color: secondary, align: 'middle', bold: true, hidden: true },
      };
    case 'business-modern-04':
      return {
        ...base,
        phone: { x: 16, y: 93.2, w: 36, h: 5, fontSize: 2.8, color: '#FFFFFF', align: 'middle', bold: true },
        address: { x: 50, y: 93.2, w: 36, h: 5, fontSize: 2.8, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 10, y: 85, w: 80, h: 5, fontSize: 2.4, color: secondary, align: 'middle', bold: false, hidden: true },
      };
    case 'business-yellow-blue-footer':
    case 'business-gold-footer':
      return {
        ...base,
        phone: { x: 2, y: 91.5, w: 34, h: 6, fontSize: 3.1, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 48, y: 88.5, w: 48, h: 4.8, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 48, y: 94.8, w: 48, h: 4.8, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: false },
      };
    case 'business-green-red-footer':
      return {
        ...base,
        email: { x: 18, y: 88, w: 64, h: 5, fontSize: 2.7, color: '#FFFFFF', align: 'middle', bold: true },
        phone: { x: 16, y: 94.3, w: 33, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'end', bold: true },
        address: { x: 51, y: 94.3, w: 33, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'start', bold: true },
      };
    case 'business-blue-contact':
    case 'business-sky-tab':
      return {
        ...base,
        phone: { x: 32, y: 83.5, w: 36, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 10, y: 89.3, w: 80, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 94.8, w: 80, h: 5, fontSize: 2.5, color: '#0F172A', align: 'middle', bold: true },
      };
    case 'business-modern-09':
      return {
        ...base,
        phone: { x: 2, y: 88, w: 28, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 48, y: 88, w: 50, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-modern-10':
      return {
        ...base,
        phone: { x: 3, y: 88.5, w: 36, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 52, y: 88.5, w: 46, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-black-contact':
    case 'business-magenta-dark':
      return {
        ...base,
        phone: { x: 4, y: 89.5, w: 29, h: 5.5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 42, y: 89.5, w: 36, h: 5.5, fontSize: 2.1, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 78, y: 89.5, w: 20, h: 5.5, fontSize: 2.1, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-teal-geometric':
      return {
        ...base,
        email: { x: 16, y: 89, w: 48, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: false },
        phone: { x: 70, y: 89, w: 28, h: 5, fontSize: 2.6, color: '#0F172A', align: 'middle', bold: true },
        address: { x: 10, y: 95, w: 80, h: 4.8, fontSize: 2.5, color: '#0F172A', align: 'middle', bold: true },
      };
    case 'business-teal-wave':
    case 'business-mint-modern':
      return {
        ...base,
        phone: { x: 6, y: 88, w: 42, h: 4.5, fontSize: 2.4, color: '#FFFFFF', align: 'end', bold: true },
        email: { x: 52, y: 88, w: 42, h: 4.5, fontSize: 2.4, color: '#FFFFFF', align: 'start', bold: true },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-purple-gold':
      return {
        ...base,
        phone: { x: 6, y: 88.5, w: 42, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'end', bold: false },
        email: { x: 52, y: 88.5, w: 42, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'start', bold: false },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.6, color: '#111827', align: 'middle', bold: true },
      };
    case 'business-cyan-navy':
      return {
        ...base,
        phone: { x: 2, y: 89, w: 30, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 40, y: 89, w: 56, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 95, w: 80, h: 4.8, fontSize: 2.4, color: '#0F172A', align: 'middle', bold: true },
      };
    case 'business-maroon-gold':
    case 'business-bronze-ribbon':
    case 'business-royal-gold-arch':
    case 'business-saffron-heritage':
    case 'business-obsidian-gold':
      return {
        ...base,
        phone: { x: 6, y: 89.5, w: 42, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'end', bold: true },
        email: { x: 52, y: 89.5, w: 42, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'start', bold: true },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.5, color: '#FDE68A', align: 'middle', bold: true },
      };
    case 'business-indigo-coral':
    case 'business-coral-card':
      return {
        ...base,
        phone: { x: 4, y: 89.2, w: 42, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 48, y: 89.2, w: 48, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 94.8, w: 80, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-emerald-pill':
      return {
        ...base,
        phone: { x: 4, y: 90.5, w: 30, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 38, y: 88.8, w: 54, h: 4, fontSize: 2.2, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 38, y: 92.5, w: 54, h: 4, fontSize: 2.2, color: '#A7F3D0', align: 'middle', bold: true },
      };
    case 'business-amber-curve':
      return {
        ...base,
        phone: { x: 6, y: 88.5, w: 42, h: 5, fontSize: 2.4, color: '#111827', align: 'end', bold: true },
        address: { x: 52, y: 88.5, w: 42, h: 5, fontSize: 2.4, color: '#111827', align: 'start', bold: true },
        email: { x: 10, y: 94.8, w: 80, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
      };
    case 'business-rose-diagonal':
    case 'business-emerald-ribbon':
      return {
        ...base,
        email: { x: 14, y: 89.3, w: 72, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        phone: { x: 16, y: 94.8, w: 32, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'end', bold: true },
        address: { x: 52, y: 94.8, w: 32, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'start', bold: true },
      };
    case 'business-violet-silver':
    case 'business-olive-classic':
      return {
        ...base,
        phone: { x: 6, y: 88.8, w: 42, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'end', bold: true },
        email: { x: 52, y: 88.8, w: 42, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'start', bold: true },
        address: { x: 10, y: 94.8, w: 80, h: 5, fontSize: 2.5, color: secondary, align: 'middle', bold: true },
      };
    case 'business-forest-lime':
      return {
        ...base,
        phone: { x: 2, y: 89, w: 36, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 46, y: 89, w: 52, h: 5, fontSize: 2.4, color: '#14532D', align: 'middle', bold: true },
        address: { x: 10, y: 95, w: 80, h: 4.8, fontSize: 2.5, color: '#FFFFFF', align: 'middle', bold: true },
      };
    case 'business-steel-orange':
      return {
        ...base,
        phone: { x: 2, y: 89, w: 46, h: 5, fontSize: 2.6, color: '#FFFFFF', align: 'middle', bold: true },
        email: { x: 52, y: 89, w: 46, h: 5, fontSize: 2.3, color: '#FFFFFF', align: 'middle', bold: false },
        address: { x: 10, y: 95, w: 80, h: 4.8, fontSize: 2.5, color: secondary, align: 'middle', bold: true },
      };
    case 'business-crimson-chevron':
      return {
        ...base,
        email: { x: 4, y: 89, w: 56, h: 5, fontSize: 2.4, color: '#FFFFFF', align: 'middle', bold: false },
        phone: { x: 68, y: 89, w: 30, h: 5, fontSize: 2.5, color: '#111827', align: 'middle', bold: true },
        address: { x: 10, y: 95, w: 80, h: 4.8, fontSize: 2.5, color: secondary, align: 'middle', bold: true },
      };
    case 'business-midnight-teal':
    case 'business-neon-cyber':
    case 'business-navy-diamond':
      return {
        ...base,
        phone: { x: 6, y: 89.5, w: 42, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'end', bold: true },
        email: { x: 52, y: 89.5, w: 42, h: 5, fontSize: 2.5, color: '#FFFFFF', align: 'start', bold: true },
        address: { x: 10, y: 94.5, w: 80, h: 5, fontSize: 2.5, color: accent, align: 'middle', bold: true },
      };
    default:
      return base;
  }
}

const artisticCanvasStyles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});

function renderVectorIconInBox(
  iconName: CanvasIconName,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  opacity: number,
) {
  const size = Math.min(w, h);
  const ox = x + (w - size) / 2;
  const oy = y + (h - size) / 2;
  const scale = size / 24;
  const transform = `translate(${ox}, ${oy}) scale(${scale})`;

  switch (iconName) {
    case 'phone':
      return (
        <Path
          d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.24c1.1.36 2.3.56 3.6.56a1 1 0 011 1V20a1 1 0 01-1 1C10.6 21 3 13.4 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.03l-2.2 2.2z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
    case 'mail':
      return (
        <Path
          d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm8 7.5L4.5 6.5v11.5h15V6.5L12 11.5z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
    case 'location':
      return (
        <Path
          d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
    case 'globe':
      return (
        <Path
          d="M12 2a10 10 0 100 20 10 10 0 000-20zm6.93 6h-2.95a15.65 15.65 0 00-1.38-3.56A8.03 8.03 0 0118.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 015.08 16zm2.95-8H5.08a7.99 7.99 0 014.33-3.56A15.65 15.65 0 008.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 01-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
    case 'star':
      return (
        <Path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
    case 'heart':
      return (
        <Path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill={color}
          fillOpacity={opacity}
          transform={transform}
        />
      );
  }
}

function renderCanvasBorder(border: CanvasBorderConfig) {
  if (!border || border.style === 'none' || border.width <= 0) return null;

  const p = Math.max(0.5, Math.min(8, border.inset));
  const w = 100 - p * 2;
  const h = 100 - p * 2;
  const sw = border.width;
  const c1 = border.color || '#DC2626';
  const c2 = border.secondaryColor || '#1E293B';

  switch (border.style) {
    case 'solid':
      return <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeWidth={sw} />;
    case 'dashed':
      return (
        <Rect
          x={p}
          y={p}
          width={w}
          height={h}
          fill="none"
          stroke={c1}
          strokeWidth={sw}
          strokeDasharray="3,2"
        />
      );
    case 'dotted':
      return (
        <Rect
          x={p}
          y={p}
          width={w}
          height={h}
          fill="none"
          stroke={c1}
          strokeWidth={sw}
          strokeDasharray="1,1.6"
        />
      );
    case 'double':
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeWidth={sw} />
          <Rect
            x={p + 1.8}
            y={p + 1.8}
            width={Math.max(0, w - 3.6)}
            height={Math.max(0, h - 3.6)}
            fill="none"
            stroke={c1}
            strokeWidth={Math.max(0.25, sw * 0.55)}
          />
        </G>
      );
    case 'triple':
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeWidth={sw} />
          <Rect
            x={p + 1.5}
            y={p + 1.5}
            width={Math.max(0, w - 3)}
            height={Math.max(0, h - 3)}
            fill="none"
            stroke={c2}
            strokeWidth={Math.max(0.25, sw * 0.45)}
          />
          <Rect
            x={p + 3}
            y={p + 3}
            width={Math.max(0, w - 6)}
            height={Math.max(0, h - 6)}
            fill="none"
            stroke={c1}
            strokeWidth={Math.max(0.25, sw * 0.45)}
          />
        </G>
      );
    case 'dual-tone':
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c2} strokeWidth={sw * 1.4} />
          <Rect
            x={p + 1.6}
            y={p + 1.6}
            width={Math.max(0, w - 3.2)}
            height={Math.max(0, h - 3.2)}
            fill="none"
            stroke={c1}
            strokeWidth={Math.max(0.35, sw * 0.75)}
          />
        </G>
      );
    case 'corners': {
      const len = 14;
      return (
        <G stroke={c1} strokeWidth={sw * 1.4} fill="none">
          <Polyline points={`${p},${p + len} ${p},${p} ${p + len},${p} `} />
          <Polyline points={`${100 - p - len},${p} ${100 - p},${p} ${100 - p},${p + len} `} />
          <Polyline points={`${p},${100 - p - len} ${p},${100 - p} ${p + len},${100 - p} `} />
          <Polyline points={`${100 - p - len},${100 - p} ${100 - p},${100 - p} ${100 - p},${100 - p - len} `} />
        </G>
      );
    }
    case 'ornate': {
      const tri = 10;
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c2} strokeWidth={Math.max(0.3, sw * 0.6)} />
          <Polygon points={`${p},${p} ${p + tri},${p} ${p},${p + tri} `} fill={c1} />
          <Polygon points={`${100 - p},${p} ${100 - p - tri},${p} ${100 - p},${p + tri} `} fill={c1} />
          <Polygon points={`${p},${100 - p} ${p + tri},${100 - p} ${p},${100 - p - tri} `} fill={c1} />
          <Polygon points={`${100 - p},${100 - p} ${100 - p - tri},${100 - p} ${100 - p},${100 - p - tri} `} fill={c1} />
        </G>
      );
    }
    case 'glow':
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeOpacity={0.28} strokeWidth={sw * 3.2} />
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeWidth={Math.max(0.4, sw * 0.85)} />
        </G>
      );
    case 'royal-arch':
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c1} strokeWidth={sw} />
          <Path
            d={`M${p + 4},${p + 18} Q${p + 4},${p + 4} 50, ${p + 4} Q${100 - p - 4},${p + 4} ${100 - p - 4},${p + 18} `}
            fill="none"
            stroke={c2}
            strokeWidth={Math.max(0.4, sw * 0.8)}
          />
          <Circle cx={p + 4} cy={p + 4} r="1.4" fill={c1} />
          <Circle cx={100 - p - 4} cy={p + 4} r="1.4" fill={c1} />
        </G>
      );
    case 'diamond-corners': {
      const d = 4.5;
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c2} strokeWidth={sw * 0.7} />
          <Polygon points={`${p},${p - d} ${p + d},${p} ${p},${p + d} ${p - d},${p} `} fill={c1} />
          <Polygon points={`${100 - p},${p - d} ${100 - p + d},${p} ${100 - p},${p + d} ${100 - p - d},${p} `} fill={c1} />
          <Polygon points={`${p},${100 - p - d} ${p + d},${100 - p} ${p},${100 - p + d} ${p - d},${100 - p} `} fill={c1} />
          <Polygon points={`${100 - p},${100 - p - d} ${100 - p + d},${100 - p} ${100 - p},${100 - p + d} ${100 - p - d},${100 - p} `} fill={c1} />
        </G>
      );
    }
    case 'tech-hud': {
      const len = 16;
      return (
        <G>
          <Rect x={p} y={p} width={w} height={h} fill="none" stroke={c2} strokeOpacity={0.35} strokeWidth={0.35} />
          <G stroke={c1} strokeWidth={sw * 1.5} fill="none">
            <Polyline points={`${p},${p + len} ${p},${p} ${p + len},${p} `} />
            <Polyline points={`${100 - p - len},${p} ${100 - p},${p} ${100 - p},${p + len} `} />
            <Polyline points={`${p},${100 - p - len} ${p},${100 - p} ${p + len},${100 - p} `} />
            <Polyline points={`${100 - p - len},${100 - p} ${100 - p},${100 - p} ${100 - p},${100 - p - len} `} />
          </G>
          <Line x1="35" y1={p} x2="65" y2={p} stroke={c1} strokeWidth={sw * 1.2} />
        </G>
      );
    }
    case 'ribbon-edge':
      return (
        <G>
          <Rect x="0" y="0" width="100" height="2" fill={c1} />
          <Rect x="0" y="0" width="2" height="100" fill={c2} />
          <Rect x="98" y="0" width="2" height="100" fill={c2} />
          <Rect x={p + 1.5} y={p + 1.5} width={Math.max(0, w - 3)} height={Math.max(0, h - 3)} fill="none" stroke={c1} strokeWidth={0.4} />
        </G>
      );
    default:
      return null;
  }
}

function renderSlotSvgText(slot: FrameFieldSlot, value: string) {
  if (slot.hidden || !value) return null;
  const tx =
    slot.align === 'start'
      ? slot.x
      : slot.align === 'end'
        ? slot.x + slot.w
        : slot.x + slot.w / 2;
  const ty = slot.y + slot.h / 2 + slot.fontSize * 0.35;
  return (
    <SvgText
      x={tx}
      y={ty}
      fontSize={slot.fontSize}
      fontWeight={slot.bold === false ? 'normal' : 'bold'}
      textAnchor={slot.align}
      fill={slot.color}
    >
      {value}
    </SvgText>
  );
}

export function ArtisticFrameCanvas({
  frame,
  phone = '',
  email = '',
  address = '',
  website = '',
  brandTitle = '',
  logoUri = null,
  layoutOverrides,
  hideFrameBorder = false,
}: ArtisticFrameProps) {
  const layout = (frame.artisticLayout || '') as string;
  const secondary = frame.secondary || '#1E293B';
  const accent = frame.accent || '#DC2626';
  const customCfg = frame.customConfig;
  const canvasCfg = frame.canvasConfig;
  const isCanvasStudio = layout === 'canvas-studio' && Boolean(canvasCfg);
  const isCustomDesigner = layout === 'custom-designer' && Boolean(customCfg);

  const safePhone =
    customCfg?.showPhone === false
      ? ''
      : (customCfg?.customPhone?.trim() || phone || '');
  const safeEmail =
    customCfg?.showEmail === false
      ? ''
      : (customCfg?.customEmail?.trim() || email || '');
  const safeAddress =
    customCfg?.showAddress === false
      ? ''
      : (customCfg?.customAddress?.trim() || address || '');
  const safeTitle =
    customCfg?.titlePosition === 'none'
      ? ''
      : (customCfg?.customBrandTitle?.trim() || brandTitle || '');

  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const resolvedLogo = normalizeLogoUri(logoUri);

  const defaultSlots = useMemo(() => getDefaultFrameSlots(frame), [frame]);
  const slots = useMemo(
    () => ({
      logo: { ...defaultSlots.logo, ...layoutOverrides?.logo },
      brandTitle: { ...defaultSlots.brandTitle, ...layoutOverrides?.brandTitle },
      phone: { ...defaultSlots.phone, ...layoutOverrides?.phone },
      email: { ...defaultSlots.email, ...layoutOverrides?.email },
      address: { ...defaultSlots.address, ...layoutOverrides?.address },
    }),
    [defaultSlots, layoutOverrides],
  );

  // CANVAS STUDIO FRAME — each element uses its own exact coordinates, plus optional CreateScreen layoutOverrides
  if (isCanvasStudio && canvasCfg) {
    const logoElements = canvasCfg.elements.filter(el => el.type === 'logo');
    const overrideLogo = layoutOverrides?.logo;
    const firstTypedIds: Partial<Record<CanvasElementType, string>> = {};
    for (const el of canvasCfg.elements) {
      if (!firstTypedIds[el.type]) firstTypedIds[el.type] = el.id;
    }

    return (
      <View style={artisticCanvasStyles.root} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          {renderCanvasBorder(canvasCfg.border)}

          {canvasCfg.elements.map(el => {
            if (el.type === 'logo') return null;

            const opacity = el.opacity ?? 1;
            const rot = el.rotation ?? 0;

            if (
              el.type === 'brandTitle' ||
              el.type === 'phone' ||
              el.type === 'email' ||
              el.type === 'address'
            ) {
              const isPrimarySlot = firstTypedIds[el.type] === el.id;
              const ov = isPrimarySlot ? layoutOverrides?.[el.type] : undefined;
              const slot: FrameFieldSlot = {
                x: ov?.x ?? el.x,
                y: ov?.y ?? el.y,
                w: ov?.w ?? el.w,
                h: ov?.h ?? el.h,
                fontSize: ov?.fontSize ?? el.fontSize ?? 2.6,
                color: ov?.color ?? el.color,
                align: ov?.align ?? el.align ?? 'middle',
                bold: ov?.bold ?? el.bold !== false,
                hidden: ov?.hidden ?? false,
              };
              if (slot.hidden) return null;

              let value = el.text?.trim() || '';
              if (!value) {
                if (el.type === 'brandTitle') value = safeTitle || 'Your Brand Name';
                else if (el.type === 'phone') value = safePhone || '+91 98765 43210';
                else if (el.type === 'email') value = safeEmail || 'info@business.com';
                else if (el.type === 'address') value = safeAddress || 'Your Business Address';
              }

              const cx = slot.x + slot.w / 2;
              const cy = slot.y + slot.h / 2;
              const transform = rot ? `rotate(${rot} ${cx} ${cy})` : undefined;
              const tx =
                slot.align === 'start'
                  ? slot.x
                  : slot.align === 'end'
                    ? slot.x + slot.w
                    : slot.x + slot.w / 2;
              const ty = slot.y + slot.h / 2 + slot.fontSize * 0.35;

              return (
                <SvgText
                  key={el.id}
                  x={tx}
                  y={ty}
                  fontSize={slot.fontSize}
                  fontWeight={slot.bold === false ? 'normal' : 'bold'}
                  textAnchor={slot.align}
                  fill={slot.color}
                  fillOpacity={opacity}
                  transform={transform}
                >
                  {value}
                </SvgText>
              );
            }

            const cx = el.x + el.w / 2;
            const cy = el.y + el.h / 2;
            const transform = rot ? `rotate(${rot} ${cx} ${cy})` : undefined;

            if (el.type === 'rect') {
              return (
                <Rect
                  key={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.w}
                  height={el.h}
                  rx={el.radius ?? 0}
                  fill={el.color}
                  fillOpacity={opacity}
                  stroke={el.strokeColor}
                  strokeWidth={el.strokeWidth ?? 0}
                  transform={transform}
                />
              );
            }

            if (el.type === 'circle') {
              const r = Math.min(el.w, el.h) / 2;
              return (
                <Circle
                  key={el.id}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={el.color}
                  fillOpacity={opacity}
                  stroke={el.strokeColor}
                  strokeWidth={el.strokeWidth ?? 0}
                />
              );
            }

            if (el.type === 'triangle') {
              return (
                <Polygon
                  key={el.id}
                  points={`${el.x + el.w / 2},${el.y} ${el.x + el.w},${el.y + el.h} ${el.x},${el.y + el.h} `}
                  fill={el.color}
                  fillOpacity={opacity}
                  stroke={el.strokeColor}
                  strokeWidth={el.strokeWidth ?? 0}
                  transform={transform}
                />
              );
            }

            if (el.type === 'ribbon') {
              const cut = Math.min(3.5, el.w * 0.15);
              return (
                <Polygon
                  key={el.id}
                  points={`${el.x},${el.y} ${el.x + el.w},${el.y} ${el.x + el.w - cut},${el.y + el.h / 2} ${el.x + el.w},${el.y + el.h} ${el.x},${el.y + el.h} ${el.x + cut},${el.y + el.h / 2} `}
                  fill={el.color}
                  fillOpacity={opacity}
                  transform={transform}
                />
              );
            }

            if (el.type === 'wave') {
              const topY = el.y + el.h * 0.35;
              const peakY = el.y - el.h * 0.35;
              return (
                <Path
                  key={el.id}
                  d={`M${el.x},${topY} Q${el.x + el.w / 2},${peakY} ${el.x + el.w},${topY} L${el.x + el.w},${el.y + el.h} L${el.x},${el.y + el.h} Z`}
                  fill={el.color}
                  fillOpacity={opacity}
                />
              );
            }

            if (el.type === 'line') {
              return (
                <Line
                  key={el.id}
                  x1={el.x}
                  y1={cy}
                  x2={el.x + el.w}
                  y2={cy}
                  stroke={el.color}
                  strokeOpacity={opacity}
                  strokeWidth={Math.max(0.35, el.strokeWidth ?? 0.8)}
                  transform={transform}
                />
              );
            }

            if (el.type === 'icon') {
              return (
                <G key={el.id} transform={transform}>
                  {renderVectorIconInBox(
                    el.iconName ?? 'star',
                    el.x,
                    el.y,
                    el.w,
                    el.h,
                    el.color,
                    opacity,
                  )}
                </G>
              );
            }

            // Custom text
            const fontSize = el.fontSize ?? 3.2;
            const align = el.align ?? 'middle';
            const tx =
              align === 'start'
                ? el.x
                : align === 'end'
                  ? el.x + el.w
                  : el.x + el.w / 2;
            const ty = el.y + el.h / 2 + fontSize * 0.35;

            return (
              <SvgText
                key={el.id}
                x={tx}
                y={ty}
                fontSize={fontSize}
                fontWeight={el.bold === false ? 'normal' : 'bold'}
                textAnchor={align}
                fill={el.color}
                fillOpacity={opacity}
                transform={transform}
              >
                {el.text?.trim() || 'Custom Text'}
              </SvgText>
            );
          })}
        </Svg>

        {!overrideLogo?.hidden &&
          logoElements.map((el, idx) => {
            const lx = idx === 0 && overrideLogo?.x !== undefined ? overrideLogo.x : el.x;
            const ly = idx === 0 && overrideLogo?.y !== undefined ? overrideLogo.y : el.y;
            const lw = idx === 0 && overrideLogo?.w !== undefined ? overrideLogo.w : el.w;
            const lh = idx === 0 && overrideLogo?.h !== undefined ? overrideLogo.h : el.h;

            const logoStyle = {
              position: 'absolute' as const,
              left: `${lx}% ` as const,
              top: `${ly}% ` as const,
              width: `${lw}% ` as const,
              height: `${lh}% ` as const,
              opacity: el.opacity ?? 1,
              borderRadius: el.radius ?? 0,
              transform: el.rotation ? [{ rotate: `${el.rotation} deg` }] : undefined,
            };

            return resolvedLogo && failedLogo !== resolvedLogo ? (
              <Image
                key={`${el.id} -${resolvedLogo} `}
                source={{ uri: resolvedLogo }}
                style={logoStyle}
                resizeMode="contain"
                fadeDuration={0}
                onError={() => setFailedLogo(resolvedLogo)}
              />
            ) : (
              <Image
                key={el.id}
                source={require('../Image/iiqt.png')}
                style={logoStyle}
                resizeMode="contain"
              />
            );
          })}
      </View>
    );
  }

  const customTextColor = customCfg?.textColor || '#FFFFFF';
  const customBorderWidth = customCfg?.borderWidth ?? 0.5;
  const customFooterStyle = customCfg?.footerStyle || 'bar';
  const logoPos = isCustomDesigner
    ? customCfg?.logoPosition ?? 'top-left'
    : 'top-left';

  const phoneEmailJoin =
    safePhone && safeEmail ? `${safePhone}  | ${safeEmail} ` : safePhone || safeEmail;

  return (
    <View style={artisticCanvasStyles.root} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        {layout === 'business-red-diagonal' && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.4" />)}
            <Polygon points="0,80 18,100 11,100 0,88" fill={accent} />
            <Polygon points="100,80 82,100 89,100 100,88" fill={accent} />
            <Rect x="0" y="92" width="100" height="8" fill={secondary} />
            <Line x1="57" y1="93.5" x2="57" y2="98.5" stroke="#FFFFFF" strokeWidth="0.35" />
          </G>
        )}

        {layout === 'business-modern-04' && (
          <G>
            {!hideFrameBorder && (<Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="#374151" strokeWidth="0.5" />)}
            <Polygon points="1.5,1.5 22,1.5 19,3.5 3.5,3.5 3.5,24 1.5,27" fill={accent} />
            <Polygon points="98.5,1.5 78,1.5 81,3.5 96.5,3.5 96.5,24 98.5,27" fill={accent} />
            <Polygon points="0,82 18,100 0,100" fill={accent} />
            <Polygon points="100,82 82,100 100,100" fill={accent} />
            <Rect x="12" y="91.5" width="76" height="8.5" fill={secondary} />
          </G>
        )}

        {layout === 'business-yellow-blue-footer' && (
          <G>
            <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
            <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
            <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
            <Rect x="97.5" y="81" width="2.5" height="19" fill="#FBBF24" />
          </G>
        )}

        {layout === 'business-green-red-footer' && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.4" />)}
            <Polygon points="0,78 16,95 16,100 0,83" fill={accent} />
            <Polygon points="100,78 84,95 84,100 100,83" fill={accent} />
            <Polygon points="0,85 16,100 0,100" fill={secondary} />
            <Polygon points="100,85 84,100 100,100" fill={secondary} />
            <Polygon points="11,87 89,87 84,93.5 16,93.5" fill={accent} />
            <Rect x="16" y="93.5" width="68" height="6.5" fill={secondary} />
          </G>
        )}

        {layout === 'business-gold-footer' && (
          <G>
            <Polyline points="35,14 95,14 95,38" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
            <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
            <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
            <Rect x="97.5" y="81" width="2.5" height="19" fill={accent} />
          </G>
        )}

        {(layout === 'business-blue-contact' || layout === 'business-sky-tab') && (
          <G>
            <Polygon points="0,0 24,0 18,4 3,4 3,24 0,28" fill={accent} />
            <Polygon points="100,0 76,0 82,4 97,4 97,24 100,28" fill={accent} />
            <Polygon points="32,83 68,83 72,89 28,89" fill={accent} />
            <Rect x="0" y="89" width="100" height="5.5" fill={secondary} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill="#E0F2FE" />
          </G>
        )}

        {layout === 'business-modern-09' && (
          <G>
            <Polygon points="0,87 35,87 30,94 0,94" fill={secondary} />
            <Polygon points="48,87 100,87 100,94 43,94" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
          </G>
        )}

        {layout === 'business-modern-10' && (
          <G>
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
          </G>
        )}

        {(layout === 'business-black-contact' || layout === 'business-magenta-dark') && (
          <G>
            <Rect x="4" y="89" width="29" height="6.5" rx="3.2" fill={accent} />
            <Rect x="39" y="88.5" width="61" height="8" rx="4" fill={secondary} />
            <Circle cx="39" cy="92.5" r="3" fill="#FFFFFF" stroke={secondary} strokeWidth="0.7" />
          </G>
        )}

        {layout === 'business-teal-geometric' && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.45" />)}
            <Polygon points="0,85 24,85 30,90 0,90" fill={accent} />
            <Rect x="0" y="88.5" width="100" height="6.5" fill={secondary} />
            <Polygon points="69,87.5 100,87.5 100,96 69,96 65,91.7" fill="#FFFFFF" stroke={accent} strokeWidth="0.8" />
            <Rect x="0" y="95" width="100" height="5" fill="#FDE68A" />
          </G>
        )}

        {(layout === 'business-teal-wave' || layout === 'business-mint-modern') && (
          <G>
            <Path d="M0,88 Q50,80 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,93 Q50,87 100,93 L100,100 L0,100 Z" fill={secondary} />
          </G>
        )}

        {layout === 'business-purple-gold' && (
          <G>
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
          </G>
        )}

        {layout === 'business-cyan-navy' && (
          <G>
            <Polygon points="0,88 38,88 33,95 0,95" fill={accent} />
            <Polygon points="40,88 100,88 100,95 35,95" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill={accent} />
          </G>
        )}

        {(layout === 'business-maroon-gold' || layout === 'business-obsidian-gold') && (
          <G>
            {!hideFrameBorder && (<Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke={accent} strokeWidth="0.6" />)}
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Line x1="0" y1="88" x2="100" y2="88" stroke={accent} strokeWidth="1" />
          </G>
        )}

        {(layout === 'business-indigo-coral' || layout === 'business-coral-card') && (
          <G>
            <Rect x="0" y="89" width="100" height="5.5" fill={accent} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill={secondary} />
          </G>
        )}

        {layout === 'business-emerald-pill' && (
          <G>
            <Rect x="3" y="88" width="94" height="10" rx="5" fill={secondary} />
            <Rect x="3" y="88" width="32" height="10" rx="5" fill={accent} />
          </G>
        )}

        {layout === 'business-amber-curve' && (
          <G>
            <Path d="M0,90 Q30,82 60,90 Q85,96 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,94 Q35,89 70,94 Q88,97 100,92 L100,100 L0,100 Z" fill={secondary} />
          </G>
        )}

        {(layout === 'business-rose-diagonal' || layout === 'business-emerald-ribbon') && (
          <G>
            <Polygon points="0,80 14,100 0,100" fill={accent} />
            <Polygon points="100,80 86,100 100,100" fill={accent} />
            <Rect x="10" y="89" width="80" height="5.5" fill={secondary} />
            <Rect x="14" y="94.5" width="72" height="5.5" fill={accent} />
          </G>
        )}

        {layout === 'business-bronze-ribbon' && (
          <G>
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Polygon points="0,88 22,88 18,100 0,100" fill={accent} />
            <Polygon points="100,88 78,88 82,100 100,100" fill={accent} />
          </G>
        )}

        {(layout === 'business-violet-silver' || layout === 'business-olive-classic') && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.4" />)}
            <Rect x="0" y="88" width="100" height="6.5" fill={secondary} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill="#F3F4F6" />
          </G>
        )}

        {layout === 'business-forest-lime' && (
          <G>
            <Polygon points="0,88 45,88 40,95 0,95" fill={secondary} />
            <Polygon points="47,88 100,88 100,95 42,95" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill={secondary} />
          </G>
        )}

        {layout === 'business-steel-orange' && (
          <G>
            <Rect x="0" y="88" width="50" height="7" fill={accent} />
            <Rect x="50" y="88" width="50" height="7" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill="#F1F5F9" />
          </G>
        )}

        {layout === 'business-crimson-chevron' && (
          <G>
            <Rect x="0" y="88" width="100" height="7" fill={secondary} />
            <Polygon points="68,88 100,88 100,95 68,95 63,91.5" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill="#FEF2F2" />
          </G>
        )}

        {layout === 'business-midnight-teal' && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.5" />)}
            <Rect x="0" y="87" width="100" height="13" fill={secondary} />
            <Rect x="0" y="87" width="100" height="1.5" fill={accent} />
          </G>
        )}

        {/* NEW PRESET FRAME DESIGNS */}
        {(layout === 'business-royal-gold-arch' || layout === 'business-saffron-heritage') && (
          <G>
            {!hideFrameBorder && (<Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke={accent} strokeWidth="0.6" />)}
            <Path d="M6,20 Q6,5 50,5 Q94,5 94,20" fill="none" stroke={accent} strokeWidth="0.5" />
            <Polygon points="1.5,1.5 14,1.5 1.5,14" fill={accent} />
            <Polygon points="98.5,1.5 86,1.5 98.5,14" fill={accent} />
            <Rect x="0" y="87.5" width="100" height="12.5" fill={secondary} />
            <Line x1="0" y1="87.5" x2="100" y2="87.5" stroke={accent} strokeWidth="1.2" />
          </G>
        )}

        {layout === 'business-neon-cyber' && (
          <G>
            <Polyline points="2,16 2,2 16,2" fill="none" stroke={accent} strokeWidth="1.2" />
            <Polyline points="84,2 98,2 98,16" fill="none" stroke={accent} strokeWidth="1.2" />
            <Rect x="0" y="87" width="100" height="13" fill={secondary} />
            <Line x1="0" y1="87" x2="100" y2="87" stroke={accent} strokeWidth="1" />
          </G>
        )}

        {layout === 'business-navy-diamond' && (
          <G>
            {!hideFrameBorder && (<Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.5" />)}
            <Polygon points="2,0 6,2 2,6 0,2" fill={accent} />
            <Polygon points="98,0 100,2 98,6 94,2" fill={accent} />
            <Rect x="0" y="87" width="100" height="13" fill={secondary} />
            <Line x1="0" y1="87" x2="100" y2="87" stroke={accent} strokeWidth="1.2" />
          </G>
        )}

        {/* LEGACY CUSTOM DESIGNER LAYOUT */}
        {isCustomDesigner && (
          <G>
            {customBorderWidth > 0 && (
              <Rect x="1.8" y="1.8" width="96.4" height="96.4" fill="none" stroke={accent} strokeWidth={customBorderWidth} />
            )}
            {customFooterStyle === 'bar' && (
              <G>
                <Rect x="0" y="88" width="100" height="12" fill={secondary} />
                <Rect x="0" y="87" width="100" height="1.4" fill={accent} />
                <SvgText x="50" y="93" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={customTextColor}>{phoneEmailJoin}</SvgText>
                <SvgText x="50" y="97.8" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill={customTextColor}>{safeAddress}</SvgText>
              </G>
            )}
          </G>
        )}

        {/* DYNAMIC EDITABLE SLOTS FOR ALL PRESET FRAMES */}
        {!isCustomDesigner && (
          <G>
            {renderSlotSvgText(slots.brandTitle, safeTitle)}
            {renderSlotSvgText(slots.phone, safePhone)}
            {renderSlotSvgText(slots.email, safeEmail)}
            {renderSlotSvgText(slots.address, safeAddress)}
          </G>
        )}

        {isCustomDesigner && safeTitle ? (
          <SvgText
            x={customCfg?.titlePosition === 'top-left' ? '5' : '95'}
            y="9.5"
            fontSize="4.2"
            fontWeight="bold"
            textAnchor={customCfg?.titlePosition === 'top-left' ? 'start' : 'end'}
            fill={accent}
          >
            {safeTitle}
          </SvgText>
        ) : null}
      </Svg>

      {/* BUSINESS LOGO */}
      {!slots.logo.hidden &&
        (!isCustomDesigner || logoPos !== 'none') &&
        (resolvedLogo && failedLogo !== resolvedLogo ? (
          <Image
            key={resolvedLogo}
            source={{ uri: resolvedLogo }}
            style={{
              position: 'absolute',
              left: isCustomDesigner ? (logoPos === 'top-right' ? '73%' : '3%') : `${slots.logo.x}% `,
              top: isCustomDesigner ? '2%' : `${slots.logo.y}% `,
              width: isCustomDesigner ? '24%' : `${slots.logo.w}% `,
              height: isCustomDesigner ? '18%' : `${slots.logo.h}% `,
            }}
            resizeMode="contain"
            fadeDuration={0}
            onError={() => setFailedLogo(resolvedLogo)}
          />
        ) : (
          <Image
            source={require('../Image/iiqt.png')}
            style={{
              position: 'absolute',
              left: isCustomDesigner ? (logoPos === 'top-right' ? '73%' : '3%') : `${slots.logo.x}% `,
              top: isCustomDesigner ? '2%' : `${slots.logo.y}% `,
              width: isCustomDesigner ? '24%' : `${slots.logo.w}% `,
              height: isCustomDesigner ? '18%' : `${slots.logo.h}% `,
            }}
            resizeMode="contain"
          />
        ))}
    </View>
  );
}

export const FRAME_CATEGORIES: { id: FrameCategoryFilter; label: string }[] = [];
export const FRAME_TYPES: FrameType[] = [];

export const SAVED_FRAMES_KEY = '@digitalpost_saved_frames';
export const CUSTOM_FRAMES_KEY = '@digitalpost_custom_frames';
export const SAVED_FOOTER_META_KEY = '@digitalpost_saved_footer_meta';
export type FooterMeta = {
  phone: string;
  email: string;
  address: string;
  brandTitle: string;
};
const CURRENT_USER_KEY = '@digitalpost_current_user_id';
const BUSINESS_STORAGE_KEY = '@digitalcontent_business_accounts_v1';
export const savedFramesKeyForUser = (uid: string) => `${SAVED_FRAMES_KEY}_${uid} `;
export const customFramesKeyForUser = (uid: string) => `${CUSTOM_FRAMES_KEY}_${uid} `;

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
  { id: 'business-royal-gold-arch', name: 'Royal Gold Arch', category: 'business', primary: '#FFFFFF', secondary: '#450A0A', accent: '#D97706', style: 'luxury-lines', artisticLayout: 'business-royal-gold-arch' as ArtisticLayout },
  { id: 'business-neon-cyber', name: 'Neon Cyber HUD', category: 'business', primary: '#FFFFFF', secondary: '#090D16', accent: '#06B6D4', style: 'neon-glow', artisticLayout: 'business-neon-cyber' as ArtisticLayout },
  { id: 'business-saffron-heritage', name: 'Saffron Heritage', category: 'business', primary: '#FFFFFF', secondary: '#7C2D12', accent: '#F97316', style: 'classic-ribbon', artisticLayout: 'business-saffron-heritage' as ArtisticLayout },
  { id: 'business-mint-modern', name: 'Mint Modern Wave', category: 'business', primary: '#FFFFFF', secondary: '#065F46', accent: '#34D399', style: 'modern-wave', artisticLayout: 'business-mint-modern' as ArtisticLayout },
  { id: 'business-obsidian-gold', name: 'Obsidian Gold Luxury', category: 'business', primary: '#FFFFFF', secondary: '#111827', accent: '#FACC15', style: 'gold-accent', artisticLayout: 'business-obsidian-gold' as ArtisticLayout },
  { id: 'business-coral-card', name: 'Coral Modern Strip', category: 'business', primary: '#FFFFFF', secondary: '#1E293B', accent: '#FB7185', style: 'split-banner', artisticLayout: 'business-coral-card' as ArtisticLayout },
  { id: 'business-navy-diamond', name: 'Navy Diamond Corner', category: 'business', primary: '#FFFFFF', secondary: '#1E3A8A', accent: '#F59E0B', style: 'corner-accent', artisticLayout: 'business-navy-diamond' as ArtisticLayout },
  { id: 'business-emerald-ribbon', name: 'Emerald Ribbon', category: 'business', primary: '#FFFFFF', secondary: '#064E3B', accent: '#10B981', style: 'classic-ribbon', artisticLayout: 'business-emerald-ribbon' as ArtisticLayout },
  { id: 'business-magenta-dark', name: 'Magenta Dark Pill', category: 'business', primary: '#FFFFFF', secondary: '#1F122B', accent: '#D946EF', style: 'minimal-pill', artisticLayout: 'business-magenta-dark' as ArtisticLayout },
  { id: 'business-olive-classic', name: 'Olive Classic Border', category: 'business', primary: '#FFFFFF', secondary: '#365314', accent: '#84CC16', style: 'bordered-classic', artisticLayout: 'business-olive-classic' as ArtisticLayout },
];

export async function loadCustomFramesForCurrentUser(): Promise<BusinessFrame[]> {
  try {
    const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
    const raw = await AsyncStorage.getItem(customFramesKeyForUser(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function resolveSavedFrames(): Promise<BusinessFrame[]> {
  try {
    const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
    const [stored, customFrames] = await Promise.all([
      AsyncStorage.getItem(savedFramesKeyForUser(uid)),
      loadCustomFramesForCurrentUser(),
    ]);

    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    const customById = new Map(customFrames.map(cf => [cf.id, cf]));
    const presetById = new Map(BUSINESS_FRAMES.map(bf => [bf.id, bf]));

    const resolvedList: BusinessFrame[] = [];
    for (const item of parsed) {
      const id = (item as { id?: string } | null)?.id;
      if (!id) continue;
      const matched = customById.get(id) ?? presetById.get(id);
      if (matched) resolvedList.push(matched);
      else if (item && typeof item === 'object' && (item as BusinessFrame).isCustom) {
        resolvedList.push(item as BusinessFrame);
      }
    }
    return resolvedList;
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

  if (!value) {
    return [raw.city, raw.state, raw.pincode ?? raw.zip]
      .filter(Boolean)
      .map(String)
      .join(', ');
  }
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

const extractBusinessTitle = (b?: Business | null) => {
  const raw: any = b ?? {};
  return String(
    raw.businessName ?? raw.name ?? raw.companyName ?? raw.shopName ?? '',
  ).trim();
};

const extractBusinessPhone = (b?: Business | null) => {
  const raw: any = b ?? {};
  return String(
    raw.mobile ?? raw.phone ?? raw.phoneNumber ?? raw.contact ?? raw.whatsapp ?? '',
  ).trim();
};

const extractBusinessEmail = (b?: Business | null) => {
  const raw: any = b ?? {};
  return String(raw.email ?? raw.businessEmail ?? raw.mail ?? '').trim();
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

const COLOR_SWATCHES = [
  '#DC2626',
  '#EA580C',
  '#D97706',
  '#16A34A',
  '#0D9488',
  '#2563EB',
  '#7C3AED',
  '#EC4899',
  '#1E293B',
  '#0F172A',
  '#FFFFFF',
  '#FDE68A',
];

const BORDER_STYLE_OPTIONS: { id: CanvasBorderStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'solid', label: 'Solid' },
  { id: 'double', label: 'Double' },
  { id: 'triple', label: 'Triple' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'corners', label: 'Corners' },
  { id: 'ornate', label: 'Ornate' },
  { id: 'dual-tone', label: 'Dual Tone' },
  { id: 'glow', label: 'Glow' },
  { id: 'royal-arch', label: 'Royal Arch' },
  { id: 'diamond-corners', label: 'Diamonds' },
  { id: 'tech-hud', label: 'Tech HUD' },
  { id: 'ribbon-edge', label: 'Ribbon Edge' },
];

const BORDER_WIDTH_OPTIONS: { label: string; value: number }[] = [
  { label: 'Thin', value: 0.45 },
  { label: 'Medium', value: 0.85 },
  { label: 'Bold', value: 1.4 },
  { label: 'Extra', value: 2.0 },
];

const BORDER_INSET_OPTIONS: { label: string; value: number }[] = [
  { label: 'Edge', value: 0.8 },
  { label: 'Normal', value: 2.0 },
  { label: 'Wide', value: 4.0 },
  { label: 'Deep', value: 6.0 },
];

const CORNER_OPTIONS: { label: string; value: FrameCornerShape }[] = [
  { label: 'Rounded', value: 'rounded' },
  { label: 'Sharp', value: 'sharp' },
  { label: 'Pill', value: 'pill' },
];

type StudioTab = 'templates' | 'add' | 'border' | 'edit' | 'layers';

type CanvasPresetId =
  | 'modern'
  | 'wave'
  | 'royal'
  | 'pill'
  | 'diagonal'
  | 'corporate'
  | 'luxury'
  | 'neon'
  | 'arch'
  | 'minimal'
  | 'dual-bar'
  | 'blank';

const CANVAS_PRESET_LIST: { id: CanvasPresetId; label: string }[] = [
  { id: 'modern', label: 'Modern Ribbon' },
  { id: 'wave', label: 'Wave Horizon' },
  { id: 'royal', label: 'Royal Ornate' },
  { id: 'pill', label: 'Pill Capsule' },
  { id: 'diagonal', label: 'Corner Slant' },
  { id: 'corporate', label: 'Corporate Pro' },
  { id: 'luxury', label: 'Gold Luxury' },
  { id: 'neon', label: 'Tech Neon HUD' },
  { id: 'arch', label: 'Royal Arch' },
  { id: 'minimal', label: 'Minimal Strip' },
  { id: 'dual-bar', label: 'Dual Bar' },
  { id: 'blank', label: 'Blank Canvas' },
];

const uidGen = (prefix: string) =>
  `${prefix} -${Date.now()} -${Math.random().toString(36).slice(2, 6)} `;

function createPresetCanvas(preset: CanvasPresetId): CanvasFrameConfig {
  const stdBizFields = (
    titleColor: string,
    phoneColor: string,
    emailColor: string,
    addrColor: string,
  ): CanvasElement[] => [
      { id: uidGen('logo'), type: 'logo', label: 'Logo', x: 3.5, y: 3, w: 21, h: 15, color: '#FFFFFF', opacity: 1 },
      { id: uidGen('title'), type: 'brandTitle', label: 'Brand Name', x: 34, y: 4.5, w: 61, h: 7, color: titleColor, fontSize: 4, bold: true, align: 'end' },
      { id: uidGen('phone'), type: 'phone', label: 'Phone', x: 5, y: 88.5, w: 42, h: 4.8, color: phoneColor, fontSize: 2.5, bold: true, align: 'start' },
      { id: uidGen('email'), type: 'email', label: 'Email', x: 49, y: 88.5, w: 46, h: 4.8, color: emailColor, fontSize: 2.4, bold: false, align: 'end' },
      { id: uidGen('addr'), type: 'address', label: 'Address', x: 8, y: 94.2, w: 84, h: 4.5, color: addrColor, fontSize: 2.4, bold: true, align: 'middle' },
    ];

  switch (preset) {
    case 'blank':
      return {
        border: { style: 'solid', color: '#DC2626', secondaryColor: '#1E293B', width: 0.6, inset: 2 },
        elements: [
          { id: uidGen('logo'), type: 'logo', label: 'Logo', x: 3, y: 3, w: 20, h: 16, color: '#FFFFFF', opacity: 1 },
        ],
      };

    case 'wave':
      return {
        border: { style: 'corners', color: '#0D9488', secondaryColor: '#134E4A', width: 0.8, inset: 2 },
        elements: [
          { id: uidGen('wave1'), type: 'wave', label: 'Accent Wave', x: 0, y: 83, w: 100, h: 17, color: '#0D9488', opacity: 1 },
          { id: uidGen('wave2'), type: 'wave', label: 'Footer Wave', x: 0, y: 88, w: 100, h: 12, color: '#134E4A', opacity: 1 },
          ...stdBizFields('#0D9488', '#FFFFFF', '#FFFFFF', '#FDE68A'),
        ],
      };

    case 'royal':
      return {
        border: { style: 'ornate', color: '#D97706', secondaryColor: '#7F1D1D', width: 0.9, inset: 2 },
        elements: [
          { id: uidGen('bar'), type: 'rect', label: 'Maroon Bar', x: 0, y: 87, w: 100, h: 13, color: '#7F1D1D', opacity: 1 },
          { id: uidGen('line'), type: 'line', label: 'Gold Divider', x: 0, y: 86, w: 100, h: 2, color: '#FDE68A', strokeWidth: 1.2, opacity: 1 },
          ...stdBizFields('#7F1D1D', '#FFFFFF', '#FFFFFF', '#FDE68A'),
        ],
      };

    case 'pill':
      return {
        border: { style: 'double', color: '#2563EB', secondaryColor: '#1E293B', width: 0.65, inset: 1.8 },
        elements: [
          { id: uidGen('pillbg'), type: 'rect', label: 'Dark Pill', x: 4, y: 87, w: 92, h: 10, radius: 5, color: '#1E293B', opacity: 1 },
          { id: uidGen('pillacc'), type: 'rect', label: 'Accent Pill', x: 4, y: 87, w: 34, h: 10, radius: 5, color: '#2563EB', opacity: 1 },
          { id: uidGen('logo'), type: 'logo', label: 'Logo', x: 4, y: 3.5, w: 20, h: 15, color: '#FFFFFF', opacity: 1 },
          { id: uidGen('title'), type: 'brandTitle', label: 'Brand Name', x: 35, y: 4.5, w: 60, h: 7, color: '#2563EB', fontSize: 4, bold: true, align: 'end' },
          { id: uidGen('phone'), type: 'phone', label: 'Phone', x: 6, y: 89.5, w: 30, h: 5, color: '#FFFFFF', fontSize: 2.5, bold: true, align: 'middle' },
          { id: uidGen('email'), type: 'email', label: 'Email', x: 40, y: 88, w: 52, h: 4, color: '#FFFFFF', fontSize: 2.2, bold: false, align: 'middle' },
          { id: uidGen('addr'), type: 'address', label: 'Address', x: 40, y: 92, w: 52, h: 4, color: '#FDE68A', fontSize: 2.1, bold: true, align: 'middle' },
        ],
      };

    case 'diagonal':
      return {
        border: { style: 'ribbon-edge', color: '#EA580C', secondaryColor: '#1E293B', width: 0.7, inset: 2 },
        elements: [
          { id: uidGen('tri1'), type: 'triangle', label: 'Left Accent', x: 0, y: 78, w: 22, h: 22, color: '#EA580C', opacity: 1 },
          { id: uidGen('tri2'), type: 'triangle', label: 'Right Accent', x: 78, y: 78, w: 22, h: 22, color: '#EA580C', opacity: 1 },
          { id: uidGen('bar'), type: 'rect', label: 'Charcoal Strip', x: 0, y: 88, w: 100, h: 12, color: '#1E293B', opacity: 1 },
          ...stdBizFields('#EA580C', '#FFFFFF', '#FFFFFF', '#FDE68A'),
        ],
      };

    case 'corporate':
      return {
        border: { style: 'dual-tone', color: '#1D4ED8', secondaryColor: '#0F172A', width: 0.7, inset: 1.5 },
        elements: [
          { id: uidGen('top'), type: 'rect', label: 'Header Strip', x: 0, y: 0, w: 100, h: 2.5, color: '#1D4ED8', opacity: 1 },
          { id: uidGen('bar1'), type: 'rect', label: 'Blue Footer', x: 0, y: 87.5, w: 100, h: 6.5, color: '#1D4ED8', opacity: 1 },
          { id: uidGen('bar2'), type: 'rect', label: 'Navy Sub Bar', x: 0, y: 94, w: 100, h: 6, color: '#0F172A', opacity: 1 },
          ...stdBizFields('#1D4ED8', '#FFFFFF', '#FFFFFF', '#E2E8F0'),
        ],
      };

    case 'luxury':
      return {
        border: { style: 'diamond-corners', color: '#D97706', secondaryColor: '#111827', width: 0.85, inset: 2.5 },
        elements: [
          { id: uidGen('bar'), type: 'rect', label: 'Obsidian Footer', x: 0, y: 87, w: 100, h: 13, color: '#111827', opacity: 1 },
          { id: uidGen('line'), type: 'line', label: 'Gold Accent Line', x: 0, y: 86.5, w: 100, h: 2, color: '#FACC15', strokeWidth: 1.3, opacity: 1 },
          ...stdBizFields('#B45309', '#FACC15', '#FFFFFF', '#FDE68A'),
        ],
      };

    case 'neon':
      return {
        border: { style: 'tech-hud', color: '#06B6D4', secondaryColor: '#0F172A', width: 0.9, inset: 2 },
        elements: [
          { id: uidGen('bar'), type: 'rect', label: 'Cyber Footer', x: 0, y: 87, w: 100, h: 13, color: '#0F172A', opacity: 1 },
          { id: uidGen('line'), type: 'line', label: 'Neon Line', x: 0, y: 86.5, w: 100, h: 2, color: '#06B6D4', strokeWidth: 1.1, opacity: 1 },
          ...stdBizFields('#06B6D4', '#22D3EE', '#FFFFFF', '#A5F3FC'),
        ],
      };

    case 'arch':
      return {
        border: { style: 'royal-arch', color: '#7C3AED', secondaryColor: '#4C1D95', width: 0.8, inset: 2 },
        elements: [
          { id: uidGen('bar'), type: 'rect', label: 'Purple Footer', x: 0, y: 87.5, w: 100, h: 12.5, color: '#4C1D95', opacity: 1 },
          ...stdBizFields('#7C3AED', '#FFFFFF', '#FFFFFF', '#EDE9FE'),
        ],
      };

    case 'minimal':
      return {
        border: { style: 'triple', color: '#334155', secondaryColor: '#94A3B8', width: 0.55, inset: 2.2 },
        elements: [
          { id: uidGen('line'), type: 'line', label: 'Clean Rule', x: 6, y: 86.5, w: 88, h: 1.5, color: '#334155', strokeWidth: 0.7, opacity: 1 },
          ...stdBizFields('#1E293B', '#1E293B', '#334155', '#475569'),
        ],
      };

    case 'dual-bar':
      return {
        border: { style: 'solid', color: '#EC4899', secondaryColor: '#1E293B', width: 0.6, inset: 1.5 },
        elements: [
          { id: uidGen('b1'), type: 'rect', label: 'Pink Bar', x: 0, y: 87, w: 50, h: 7, color: '#EC4899', opacity: 1 },
          { id: uidGen('b2'), type: 'rect', label: 'Dark Bar', x: 50, y: 87, w: 50, h: 7, color: '#1E293B', opacity: 1 },
          { id: uidGen('b3'), type: 'rect', label: 'Bottom Strip', x: 0, y: 94, w: 100, h: 6, color: '#FCE7F3', opacity: 1 },
          ...stdBizFields('#EC4899', '#FFFFFF', '#FFFFFF', '#831843'),
        ],
      };

    default:
      return {
        border: { style: 'solid', color: '#DC2626', secondaryColor: '#1E293B', width: 0.65, inset: 1.8 },
        elements: [
          { id: uidGen('rib'), type: 'ribbon', label: 'Accent Ribbon', x: 6, y: 86, w: 88, h: 7, color: '#DC2626', opacity: 1 },
          { id: uidGen('bar'), type: 'rect', label: 'Footer Bar', x: 0, y: 93, w: 100, h: 7, color: '#1E293B', opacity: 1 },
          { id: uidGen('logo'), type: 'logo', label: 'Logo', x: 3.5, y: 3.5, w: 22, h: 16, color: '#FFFFFF', opacity: 1 },
          { id: uidGen('title'), type: 'brandTitle', label: 'Brand Name', x: 34, y: 4.5, w: 61, h: 7, color: '#DC2626', fontSize: 4, bold: true, align: 'end' },
          { id: uidGen('ic1'), type: 'icon', label: 'Phone Icon', iconName: 'phone', x: 10, y: 87.5, w: 4, h: 4, color: '#FFFFFF', opacity: 1 },
          { id: uidGen('phone'), type: 'phone', label: 'Phone', x: 14.5, y: 87, w: 32, h: 5, color: '#FFFFFF', fontSize: 2.5, bold: true, align: 'start' },
          { id: uidGen('email'), type: 'email', label: 'Email', x: 48, y: 87, w: 42, h: 5, color: '#FFFFFF', fontSize: 2.4, bold: false, align: 'end' },
          { id: uidGen('addr'), type: 'address', label: 'Address', x: 8, y: 94.2, w: 84, h: 4.5, color: '#FFFFFF', fontSize: 2.4, bold: true, align: 'middle' },
        ],
      };
  }
}

function DraggableElementBox({
  element,
  selected,
  canvasSize,
  accentColor,
  onSelect,
  onMove,
}: {
  element: CanvasElement;
  selected: boolean;
  canvasSize: number;
  accentColor: string;
  onSelect: (id: string) => void;
  onMove: (id: string, nextX: number, nextY: number) => void;
}) {
  const startPosRef = useRef({ x: element.x, y: element.y });
  const latestElRef = useRef(element);
  latestElRef.current = element;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const canvasSizeRef = useRef(canvasSize);
  canvasSizeRef.current = canvasSize;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2,
        onPanResponderGrant: () => {
          startPosRef.current = { x: latestElRef.current.x, y: latestElRef.current.y };
          onSelectRef.current(latestElRef.current.id);
        },
        onPanResponderMove: (_, gs) => {
          const size = canvasSizeRef.current || 250;
          const dxPct = (gs.dx / size) * 100;
          const dyPct = (gs.dy / size) * 100;
          const nextX = Math.max(-10, Math.min(96, Math.round((startPosRef.current.x + dxPct) * 10) / 10));
          const nextY = Math.max(-10, Math.min(96, Math.round((startPosRef.current.y + dyPct) * 10) / 10));
          onMoveRef.current(latestElRef.current.id, nextX, nextY);
        },
      }),
    [],
  );

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        position: 'absolute',
        left: `${element.x}% `,
        top: `${element.y}% `,
        width: `${Math.max(element.w, 10)}% `,
        height: `${Math.max(element.h, 6)}% `,
        borderWidth: selected ? 1.5 : 0,
        borderStyle: 'dashed',
        borderColor: selected ? accentColor : 'transparent',
        backgroundColor: selected ? 'rgba(124, 58, 237, 0.09)' : 'transparent',
      }}
    >
      {selected && (
        <View
          style={{
            position: 'absolute',
            right: -4,
            bottom: -4,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: accentColor,
            borderWidth: 1,
            borderColor: '#FFFFFF',
          }}
        />
      )}
    </View>
  );
}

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
    heading: { fontSize: 22, fontWeight: '900', color: c.text },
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
    businessSummaryTitle: { color: c.text, fontSize: 13, fontWeight: '800' },
    businessSummaryDetail: { color: c.subText, fontSize: 11, marginTop: 4 },
    businessError: { color: c.danger, fontSize: 12, flex: 1, marginRight: 8 },
    retryButton: { paddingHorizontal: 10, paddingVertical: 6 },
    retryButtonText: { color: c.accent, fontSize: 12, fontWeight: '800' },
    createBanner: {
      marginHorizontal: 16,
      marginBottom: 6,
      borderRadius: 14,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.accent,
      backgroundColor: c.iconBg,
      paddingHorizontal: 14,
      paddingVertical: 11,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    createBannerIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    createBannerTextWrap: { flex: 1 },
    createBannerTitle: { color: c.text, fontSize: 13, fontWeight: '800' },
    createBannerSub: { color: c.subText, fontSize: 11, marginTop: 1 },
    loadingFull: { flex: 1, justifyContent: 'center' },
    loadingText: { color: c.subText, fontSize: 13, textAlign: 'center', paddingVertical: 8 },
    scroll: { flex: 1 },
    grid: {
      paddingHorizontal: 16,
      paddingBottom: 24,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 13,
      paddingTop: 10,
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
    createTileCard: {
      width: '48.3%',
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.accent,
      borderRadius: 18,
      padding: 12,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 204,
      gap: 8,
    },
    createTilePlus: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    createTileLabel: { color: c.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
    createTileHint: { color: c.subText, fontSize: 11, textAlign: 'center' },
    thumbWrap: { position: 'relative' },
    selectedBadge: {
      position: 'absolute',
      top: -7,
      right: -7,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: '#FFFFFF',
      zIndex: 10,
      elevation: 6,
    },
    customBadge: {
      position: 'absolute',
      top: 6,
      left: 6,
      backgroundColor: 'rgba(17, 24, 39, 0.78)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      zIndex: 8,
    },
    customBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
    cardFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 8,
      marginHorizontal: 3,
      gap: 4,
    },
    cardActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    miniActionBtn: {
      width: 26,
      height: 26,
      borderRadius: 8,
      backgroundColor: c.screen,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { color: c.text, fontWeight: '800', fontSize: 12, flex: 1 },
    subtitle: { color: c.subText, fontSize: 10, marginTop: 3, marginHorizontal: 3, marginBottom: 3 },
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
    modalRoot: { flex: 1, backgroundColor: c.screen },
    modalHeader: {
      paddingTop: top + 6,
      paddingHorizontal: 14,
      paddingBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      gap: 10,
    },
    modalNameInput: {
      flex: 1,
      height: 38,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      paddingHorizontal: 10,
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
    },
    modalSaveBtn: { backgroundColor: c.accent, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 11 },
    modalSaveBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
    canvasStage: {
      backgroundColor: c.iconBg,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    canvasToolbarTop: {
      width: '100%',
      paddingHorizontal: 16,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    canvasHint: { color: c.subText, fontSize: 11, fontWeight: '600' },
    canvasMiniRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    canvasMiniBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
    },
    canvasMiniBtnActive: { borderColor: c.accent, backgroundColor: c.accent },
    canvasMiniText: { fontSize: 11, fontWeight: '700', color: c.text },
    canvasFrameWrap: {
      backgroundColor: '#FFFFFF',
      overflow: 'hidden',
      position: 'relative',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 10,
      elevation: 5,
    },
    gridOverlay: { ...StyleSheet.absoluteFill },
    gridLineV1: { position: 'absolute', left: '33.33%', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(124,58,237,0.22)' },
    gridLineV2: { position: 'absolute', left: '66.66%', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(124,58,237,0.22)' },
    gridLineH1: { position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(124,58,237,0.22)' },
    gridLineH2: { position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(124,58,237,0.22)' },
    studioTabBar: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.screen,
      paddingHorizontal: 8,
    },
    studioTab: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      gap: 2,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    studioTabActive: { borderBottomColor: c.accent },
    studioTabText: { fontSize: 10, fontWeight: '700', color: c.subText },
    studioTabTextActive: { color: c.accent },
    modalScroll: { flex: 1 },
    modalScrollContent: { padding: 14, paddingBottom: Math.max(bottom, 20) + 12, gap: 14 },
    fieldGroup: { gap: 8 },
    fieldLabel: { color: c.text, fontSize: 12, fontWeight: '800' },
    textInput: {
      height: 42,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      paddingHorizontal: 12,
      color: c.text,
      fontSize: 13,
    },
    quickAddRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    quickAddBtn: {
      height: 42,
      paddingHorizontal: 14,
      borderRadius: 11,
      backgroundColor: c.accent,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    quickAddBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
    presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    presetPreviewCard: {
      width: '31%',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      padding: 5,
      alignItems: 'center',
      gap: 5,
    },
    presetPreviewLabel: { fontSize: 10, fontWeight: '700', color: c.text, textAlign: 'center' },
    bizCardInfo: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      padding: 10,
      gap: 3,
    },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    chipActive: { backgroundColor: c.accent, borderColor: c.accent },
    chipText: { color: c.text, fontSize: 12, fontWeight: '700' },
    chipTextActive: { color: '#FFFFFF' },
    swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, alignItems: 'center' },
    swatch: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatchActive: { borderColor: c.text, transform: [{ scale: 1.1 }] },
    hexInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    hexPreviewDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: c.border },
    hexInput: {
      flex: 1,
      height: 38,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      paddingHorizontal: 10,
      color: c.text,
      fontSize: 12,
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.iconBg,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    stepperLabel: { fontSize: 12, fontWeight: '700', color: c.text },
    stepperControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stepperBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: c.screen,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperVal: { minWidth: 36, textAlign: 'center', fontSize: 12, fontWeight: '800', color: c.text },
    nudgeWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    nudgePad: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    layerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    layerItemActive: { borderColor: c.accent, backgroundColor: c.screen },
    layerName: { flex: 1, color: c.text, fontSize: 12, fontWeight: '700' },
    emptyInspector: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28, gap: 8 },
    emptyInspectorText: { color: c.subText, fontSize: 13, textAlign: 'center' },
  });
}

function getLoggedInUserId(response: any): string {
  const user = response?.user ?? response?.data?.user ?? response?.data ?? response;
  return String(user?._id ?? user?.id ?? user?.userId ?? '').trim();
}

const LOGO_PROTOCOLS = ['https://', 'http://', 'file://', 'content://', 'data:image/'];

const safeEncodeUri = (uri: string) => {
  try {
    return encodeURI(decodeURI(uri));
  } catch {
    return uri;
  }
};

function normalizeLogoUri(value: unknown, depth = 0): string | null {
  if (value == null || depth > 3) return null;

  if (typeof value === 'string') {
    let uri = value.trim();
    if (!uri) return null;
    if (uri.startsWith('//')) uri = `https:${uri} `;
    if (!LOGO_PROTOCOLS.some(p => uri.toLowerCase().startsWith(p))) return null;
    return uri.startsWith('data:') ? uri : safeEncodeUri(uri);
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const uri = normalizeLogoUri(item, depth + 1);
      if (uri) return uri;
    }
    return null;
  }

  if (typeof value === 'object') {
    const image = value as Record<string, unknown>;
    for (const key of ['secure_url', 'url', 'uri', 'src', 'href', 'logoUrl', 'path']) {
      const uri = normalizeLogoUri(image[key], depth + 1);
      if (uri) return uri;
    }
  }
  return null;
}

function getBusinessLogo(business?: Business | null): string | null {
  if (!business) return null;
  const b = business as unknown as Record<string, unknown>;
  for (const key of Object.keys(b)) {
    if (!/logo/i.test(key)) continue;
    const uri = normalizeLogoUri(b[key]);
    if (uri) return uri;
  }
  return null;
}

function toBusinessList(res: any): Business[] {
  const list = [
    res,
    res?.businesses,
    res?.data?.businesses,
    res?.data?.list,
    res?.data,
  ].find(Array.isArray);
  return (list ?? []).map((item: any) => ({
    ...item,
    id: String(item.id ?? item._id),
  }));
}

function isValidHex(color: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color.trim());
}

export function FrameThumbnail({
  frame,
  business,
  height = 155,
  transparent = false,
  aspectRatio,
  posterUri,
  isThumbnail,
  customPhone,
  customEmail,
  customAddress,
  customTitle,
  customLogoUri,
  layoutOverrides,
}: {
  frame: BusinessFrame;
  business?: Business | null;
  height?: number;
  transparent?: boolean;
  aspectRatio?: number;
  posterUri?: string | null;
  isThumbnail?: boolean;
  customPhone?: string;
  customEmail?: string;
  customAddress?: string;
  customTitle?: string;
  customLogoUri?: string | null;
  layoutOverrides?: FrameLayoutOverrides;
}) {
  void isThumbnail;
  const { cornerShape } = frame;

  const companyName =
    (customTitle && customTitle.trim()) || extractBusinessTitle(business);
  const mobile =
    (customPhone && customPhone.trim()) || extractBusinessPhone(business);
  const email =
    (customEmail && customEmail.trim()) || extractBusinessEmail(business);
  const address =
    (customAddress && customAddress.trim()) || getBusinessAddress(business);
  const logoUri =
    normalizeLogoUri(customLogoUri) || getBusinessLogo(business) || null;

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
        logoUri={logoUri || undefined}
        layoutOverrides={layoutOverrides}
      />
    </View>
  );
}

export default function FramesScreen({ onBack, onSelectFrames }: Props) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const styles = useMemo(
    () => makeStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  const canvasPx = Math.min(screenWidth - 48, 250);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customFrames, setCustomFrames] = useState<BusinessFrame[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [footerFallbackMeta, setFooterFallbackMeta] = useState<Partial<FooterMeta>>({});
  const [businessLoading, setBusinessLoading] = useState(true);
  const [businessLoadError, setBusinessLoadError] = useState<string | null>(null);
  const screenIsActive = useRef(false);
  const businessRequestId = useRef(0);

  const [creatorVisible, setCreatorVisible] = useState(false);
  const [editingCustomId, setEditingCustomId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('My Canvas Frame');
  const [draftCornerShape, setDraftCornerShape] = useState<FrameCornerShape>('rounded');
  const [canvasConfig, setCanvasConfig] = useState<CanvasFrameConfig>(() =>
    createPresetCanvas('modern'),
  );
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [studioTab, setStudioTab] = useState<StudioTab>('templates');
  const [showGrid, setShowGrid] = useState(true);
  const [quickCustomText, setQuickCustomText] = useState('');

  const allFrames = useMemo(
    () => [...customFrames, ...BUSINESS_FRAMES],
    [customFrames],
  );

  const selectedElement = useMemo(
    () => canvasConfig.elements.find(el => el.id === selectedElId) ?? null,
    [canvasConfig.elements, selectedElId],
  );

  const previewTitle =
    extractBusinessTitle(selectedBusiness) || footerFallbackMeta.brandTitle || '';
  const previewPhone =
    extractBusinessPhone(selectedBusiness) || footerFallbackMeta.phone || '';
  const previewEmail =
    extractBusinessEmail(selectedBusiness) || footerFallbackMeta.email || '';
  const previewAddress =
    getBusinessAddress(selectedBusiness) || footerFallbackMeta.address || '';

  const draftFramePreview: BusinessFrame = useMemo(
    () => ({
      id: editingCustomId ?? 'canvas-draft-preview',
      name: draftName.trim() || 'My Canvas Frame',
      category: 'business',
      primary: '#FFFFFF',
      secondary: canvasConfig.border.secondaryColor || '#1E293B',
      accent: canvasConfig.border.color || '#DC2626',
      style: 'classic-ribbon',
      artisticLayout: 'canvas-studio',
      cornerShape: draftCornerShape,
      isCustom: true,
      canvasConfig,
    }),
    [editingCustomId, draftName, draftCornerShape, canvasConfig],
  );

  const presetPreviewFrames = useMemo(
    () =>
      CANVAS_PRESET_LIST.map(p => ({
        ...p,
        frame: {
          id: `preset - preview - ${p.id} `,
          name: p.label,
          category: 'business' as FrameCategory,
          primary: '#FFFFFF',
          secondary: '#1E293B',
          accent: '#DC2626',
          style: 'classic-ribbon' as FrameStyle,
          artisticLayout: 'canvas-studio',
          cornerShape: 'rounded' as FrameCornerShape,
          isCustom: true,
          canvasConfig: createPresetCanvas(p.id),
        } satisfies BusinessFrame,
      })),
    [],
  );

  const openCreateModal = () => {
    setEditingCustomId(null);
    setDraftName(`Canvas Frame ${customFrames.length + 1} `);
    setDraftCornerShape('rounded');
    const starter = createPresetCanvas('modern');
    setCanvasConfig(starter);
    setSelectedElId(starter.elements[0]?.id ?? null);
    setQuickCustomText('');
    setStudioTab('templates');
    setCreatorVisible(true);
  };

  const openEditModal = (frame: BusinessFrame) => {
    setEditingCustomId(frame.id);
    setDraftName(frame.name);
    setDraftCornerShape(frame.cornerShape ?? 'rounded');
    if (frame.canvasConfig) {
      setCanvasConfig(JSON.parse(JSON.stringify(frame.canvasConfig)));
      setSelectedElId(frame.canvasConfig.elements[0]?.id ?? null);
    } else {
      const fallback = createPresetCanvas('modern');
      setCanvasConfig(fallback);
      setSelectedElId(fallback.elements[0]?.id ?? null);
    }
    setQuickCustomText('');
    setStudioTab('add');
    setCreatorVisible(true);
  };

  const updateBorder = (patch: Partial<CanvasBorderConfig>) => {
    setCanvasConfig(prev => ({
      ...prev,
      border: { ...prev.border, ...patch },
    }));
  };

  const handleSelectCanvasEl = useCallback((id: string) => {
    setSelectedElId(id);
    setStudioTab('edit');
  }, []);

  const handleMoveCanvasEl = useCallback(
    (id: string, nextX: number, nextY: number) => {
      setCanvasConfig(prev => ({
        ...prev,
        elements: prev.elements.map(el =>
          el.id === id ? { ...el, x: nextX, y: nextY } : el,
        ),
      }));
    },
    [],
  );

  const updateSelectedEl = (patch: Partial<CanvasElement>) => {
    if (!selectedElId) return;
    setCanvasConfig(prev => ({
      ...prev,
      elements: prev.elements.map(el =>
        el.id === selectedElId ? { ...el, ...patch } : el,
      ),
    }));
  };

  const addCanvasElement = (
    type: CanvasElementType,
    iconName?: CanvasIconName,
    customTextValue?: string,
  ) => {
    const id = uidGen(type);
    const countOffset = (canvasConfig.elements.length % 5) * 4;
    let el: CanvasElement;

    switch (type) {
      case 'rect':
        el = { id, type: 'rect', label: 'Box / Strip', x: 10, y: 78, w: 80, h: 10, radius: 2, color: canvasConfig.border.secondaryColor || '#1E293B', opacity: 1 };
        break;
      case 'circle':
        el = { id, type: 'circle', label: 'Circle Badge', x: 40, y: 40, w: 18, h: 18, color: canvasConfig.border.color || '#DC2626', opacity: 0.95 };
        break;
      case 'triangle':
        el = { id, type: 'triangle', label: 'Corner Triangle', x: 0, y: 78, w: 22, h: 22, color: canvasConfig.border.color || '#DC2626', opacity: 1 };
        break;
      case 'ribbon':
        el = { id, type: 'ribbon', label: 'Ribbon Banner', x: 12, y: 82, w: 76, h: 8, color: canvasConfig.border.color || '#DC2626', opacity: 1 };
        break;
      case 'wave':
        el = { id, type: 'wave', label: 'Wave Footer', x: 0, y: 84, w: 100, h: 16, color: canvasConfig.border.color || '#DC2626', opacity: 1 };
        break;
      case 'line':
        el = { id, type: 'line', label: 'Divider Line', x: 10, y: 85, w: 80, h: 3, color: canvasConfig.border.color || '#DC2626', strokeWidth: 0.9, opacity: 1 };
        break;
      case 'icon':
        el = { id, type: 'icon', label: `${iconName ?? 'star'} Icon`, iconName: iconName ?? 'star', x: 45, y: 45, w: 7, h: 7, color: canvasConfig.border.color || '#DC2626', opacity: 1 };
        break;
      case 'brandTitle':
        el = { id, type: 'brandTitle', label: 'Brand Name', x: 30, y: 5, w: 65, h: 7, color: canvasConfig.border.color || '#1E293B', fontSize: 4, bold: true, align: 'end', text: '' };
        break;
      case 'phone':
        el = { id, type: 'phone', label: 'Phone', x: 6, y: 75 + (countOffset % 12), w: 42, h: 5.5, color: '#1E293B', fontSize: 2.8, bold: true, align: 'start', text: '' };
        break;
      case 'email':
        el = { id, type: 'email', label: 'Email', x: 48, y: 75 + (countOffset % 12), w: 46, h: 5.5, color: '#1E293B', fontSize: 2.6, bold: false, align: 'end', text: '' };
        break;
      case 'address':
        el = { id, type: 'address', label: 'Address', x: 10, y: 82, w: 80, h: 5.5, color: '#1E293B', fontSize: 2.6, bold: true, align: 'middle', text: '' };
        break;
      case 'logo':
        el = { id, type: 'logo', label: 'Business Logo', x: 4, y: 4, w: 22, h: 16, color: '#FFFFFF', opacity: 1 };
        break;
      default: {
        const cleanVal = customTextValue?.trim() || 'Your Text Here';
        el = {
          id,
          type: 'text',
          label: cleanVal.slice(0, 18),
          x: 15,
          y: 22 + countOffset,
          w: 70,
          h: 8,
          color: '#1E293B',
          fontSize: 3.6,
          bold: true,
          align: 'middle',
          text: cleanVal,
        };
      }
    }

    setCanvasConfig(prev => ({
      ...prev,
      elements: [...prev.elements, el],
    }));
    setSelectedElId(el.id);
    setStudioTab('edit');
  };

  const duplicateSelectedEl = () => {
    if (!selectedElement) return;
    const copy: CanvasElement = {
      ...selectedElement,
      id: uidGen(selectedElement.type),
      label: `${selectedElement.label} Copy`,
      x: Math.min(85, selectedElement.x + 4),
      y: Math.min(85, selectedElement.y + 4),
    };
    setCanvasConfig(prev => ({
      ...prev,
      elements: [...prev.elements, copy],
    }));
    setSelectedElId(copy.id);
  };

  const deleteElementById = (id: string) => {
    setCanvasConfig(prev => ({
      ...prev,
      elements: prev.elements.filter(el => el.id !== id),
    }));
    if (selectedElId === id) setSelectedElId(null);
  };

  const moveLayerOrder = (id: string, dir: 'up' | 'down') => {
    setCanvasConfig(prev => {
      const idx = prev.elements.findIndex(el => el.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= prev.elements.length) return prev;
      const next = [...prev.elements];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, elements: next };
    });
  };

  const saveCustomFrame = async () => {
    if (!draftName.trim()) {
      Alert.alert('Name required', 'Please enter a name for your custom frame.');
      return;
    }

    const newFrame: BusinessFrame = {
      ...draftFramePreview,
      id: editingCustomId ?? `custom - frame - ${Date.now()} `,
      name: draftName.trim(),
    };

    const nextCustomList = editingCustomId
      ? customFrames.map(f => (f.id === editingCustomId ? newFrame : f))
      : [newFrame, ...customFrames];

    try {
      const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
      await AsyncStorage.setItem(customFramesKeyForUser(uid), JSON.stringify(nextCustomList));
      setCustomFrames(nextCustomList);
      setSelectedIds(prev => (prev.includes(newFrame.id) ? prev : [newFrame.id, ...prev]));
      setSavedOnce(false);
      setCreatorVisible(false);
    } catch (error) {
      console.error('Save custom frame error:', error);
      Alert.alert('Error', 'Could not save custom frame. Please try again.');
    }
  };

  const deleteCustomFrame = (frame: BusinessFrame) => {
    Alert.alert('Delete Custom Frame', `Are you sure you want to delete "${frame.name}" ? `, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
            const nextCustomList = customFrames.filter(f => f.id !== frame.id);
            await AsyncStorage.setItem(customFramesKeyForUser(uid), JSON.stringify(nextCustomList));
            setCustomFrames(nextCustomList);

            const nextSelected = selectedIds.filter(id => id !== frame.id);
            setSelectedIds(nextSelected);

            const merged = [...nextCustomList, ...BUSINESS_FRAMES];
            const nextSaved = merged.filter(f => nextSelected.includes(f.id));
            await AsyncStorage.setItem(savedFramesKeyForUser(uid), JSON.stringify(nextSaved));
            onSelectFrames?.(nextSaved);
          } catch (error) {
            console.error('Delete custom frame error:', error);
          }
        },
      },
    ]);
  };

  const loadBusinesses = useCallback(async () => {
    if (!screenIsActive.current) return;

    const requestId = ++businessRequestId.current;
    const isCurrentRequest = () =>
      screenIsActive.current && requestId === businessRequestId.current;

    setBusinessLoading(true);
    setBusinessLoadError(null);

    try {
      let userId = '';
      let userProfile: any = null;
      try {
        const uRes = await getUser();
        userProfile = uRes?.user ?? uRes?.data?.user ?? uRes?.data ?? uRes;
        userId = getLoggedInUserId(uRes);
      } catch (error) {
        console.warn('getUser failed:', error);
      }
      userId = userId || (await AsyncStorage.getItem(CURRENT_USER_KEY)) || '';

      // Load any saved footer meta as fallback
      try {
        const rawMeta = await AsyncStorage.getItem(`${SAVED_FOOTER_META_KEY}_${userId || 'guest'} `);
        if (rawMeta && isCurrentRequest()) {
          setFooterFallbackMeta(JSON.parse(rawMeta));
        }
      } catch { }

      let list: Business[] = [];
      if (userId) {
        const cacheKey = `${BUSINESS_STORAGE_KEY}_${userId} `;
        try {
          const response: any = await getBusinesses(userId);
          list = toBusinessList(response);
        } catch (apiError) {
          const cached =
            (await AsyncStorage.getItem(cacheKey)) ||
            (await AsyncStorage.getItem(BUSINESS_STORAGE_KEY));
          if (cached) list = toBusinessList(JSON.parse(cached));
          else if (!userProfile) throw apiError;
        }
      }

      let activeId = '';
      if (userId) {
        try {
          const activeRes: any = await getActiveBusiness(userId);
          const activeObj =
            activeRes?.business ?? activeRes?.data?.business ?? activeRes?.data ?? activeRes;
          activeId = String(activeObj?.id ?? activeObj?._id ?? '');
        } catch (error) {
          console.warn('getActiveBusiness failed:', error);
        }
      }

      let matched = list.find(item => item.id === activeId) ?? list[0] ?? null;

      // Fallback to logged-in user details if no business profile exists yet
      if (!matched && userProfile) {
        matched = {
          id: userId || 'user-fallback',
          businessName: userProfile.businessName || userProfile.name || '',
          mobile: userProfile.mobile || userProfile.phone || '',
          email: userProfile.email || '',
          address: userProfile.address || '',
          logo: userProfile.logo || '',
        } as unknown as Business;
      }

      if (isCurrentRequest()) {
        setSelectedBusiness(matched);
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
          const [loadedCustom, resolved] = await Promise.all([
            loadCustomFramesForCurrentUser(),
            resolveSavedFrames(),
          ]);
          if (screenIsActive.current) {
            setCustomFrames(loadedCustom);
            const validIdSet = new Set([
              ...loadedCustom.map(f => f.id),
              ...BUSINESS_FRAMES.map(f => f.id),
            ]);
            const savedIds = resolved.map(f => f.id).filter(id => validIdSet.has(id));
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
      current.includes(id) ? current.filter(item => item !== id) : [...current, id],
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
      Alert.alert('No frames selected', 'Please select at least one frame before saving.');
      return;
    }

    setSaving(true);

    try {
      const selectedFrames = allFrames.filter(frame => selectedIds.includes(frame.id));
      const uid = (await AsyncStorage.getItem(CURRENT_USER_KEY)) || 'guest';
      await AsyncStorage.setItem(savedFramesKeyForUser(uid), JSON.stringify(selectedFrames));
      onSelectFrames?.(selectedFrames);
      setSavedOnce(true);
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
          <Text style={styles.heading}>Choose Frames</Text>
        </View>

        <Pressable
          style={[styles.saveTop, savedOnce && styles.saveTopSaved, disabled && styles.disabled]}
          onPress={saveSelectedFrames}
          disabled={disabled}
        >
          <Text style={styles.saveTopText}>
            {saving ? 'SAVING...' : savedOnce ? 'SAVED' : 'SAVE'}
          </Text>
          <Icon name={savedOnce ? 'checkmark-done' : 'checkmark'} size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      {businessLoadError ? (
        <View style={[styles.businessSummary, { flexDirection: 'row', alignItems: 'center' }]}>
          <Text style={styles.businessError}>
            Could not load business details: {businessLoadError}
          </Text>
          <Pressable style={styles.retryButton} onPress={loadBusinesses}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : selectedBusiness ? (
        <View style={styles.businessSummary}>
          <Text style={styles.businessSummaryTitle}>
            {previewTitle ? `Previewing: ${previewTitle} ` : 'Business Profile Connected'}
          </Text>
          {[previewPhone, previewEmail, selectedBusiness.website, previewAddress]
            .filter(Boolean)
            .map((detail, index) => (
              <Text key={`${index} -${detail} `} style={styles.businessSummaryDetail}>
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

      <Pressable style={styles.createBanner} onPress={openCreateModal}>
        <View style={styles.createBannerIcon}>
          <Icon name="color-wand-outline" size={19} color="#FFFFFF" />
        </View>
        <View style={styles.createBannerTextWrap}>
          <Text style={styles.createBannerTitle}>Open Canvas Frame Studio</Text>
          <Text style={styles.createBannerSub}>
            Design borders, drag shapes, icons, logo & text freely
          </Text>
        </View>
        <Icon name="add-circle" size={24} color={colors.accent} />
      </Pressable>

      {loading || businessLoading ? (
        <View style={styles.loadingFull}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.loadingText}>Loading frames...</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          <Pressable style={styles.createTileCard} onPress={openCreateModal}>
            <View style={styles.createTilePlus}>
              <Icon name="add" size={26} color="#FFFFFF" />
            </View>
            <Text style={styles.createTileLabel}>Create Frame</Text>
            <Text style={styles.createTileHint}>Canvas editor with borders, shapes & drag</Text>
          </Pressable>

          {allFrames.map(frame => {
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
                    customTitle={previewTitle}
                    customPhone={previewPhone}
                    customEmail={previewEmail}
                    customAddress={previewAddress}
                    height={155}
                  />
                  {frame.isCustom && (
                    <View style={styles.customBadge}>
                      <Text style={styles.customBadgeText}>CUSTOM</Text>
                    </View>
                  )}
                  {selected && (
                    <View style={styles.selectedBadge}>
                      <Icon name="checkmark" size={15} color="#FFFFFF" />
                    </View>
                  )}
                </View>

                <View style={styles.cardFooterRow}>
                  <Text style={styles.name} numberOfLines={1}>{frame.name}</Text>
                  {frame.isCustom && (
                    <View style={styles.cardActionsRow}>
                      <Pressable style={styles.miniActionBtn} onPress={() => openEditModal(frame)} hitSlop={6}>
                        <Icon name="create-outline" size={14} color={colors.text} />
                      </Pressable>
                      <Pressable style={styles.miniActionBtn} onPress={() => deleteCustomFrame(frame)} hitSlop={6}>
                        <Icon name="trash-outline" size={14} color={colors.danger} />
                      </Pressable>
                    </View>
                  )}
                </View>

                <Text style={styles.subtitle}>{selected ? 'Selected ✓' : 'Tap to select'}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.footerBottom}>
        <Pressable
          style={[styles.footerButton, savedOnce && styles.footerButtonSaved, disabled && styles.disabled]}
          onPress={saveSelectedFrames}
          disabled={disabled}
        >
          <Icon name={savedOnce ? 'checkmark-done' : 'save-outline'} size={20} color="#FFFFFF" />
          <Text style={styles.footerButtonText}>
            {saving ? 'Saving frames...' : savedOnce ? 'Saved ✓' : 'Apply Selected Frame'}
          </Text>
        </Pressable>
      </View>

      {/* INTERACTIVE CANVAS FRAME STUDIO MODAL */}
      <Modal visible={creatorVisible} animationType="slide" onRequestClose={() => setCreatorVisible(false)}>
        <View style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Pressable style={styles.back} onPress={() => setCreatorVisible(false)}>
              <Icon name="close" size={22} color={colors.text} />
            </Pressable>
            <TextInput
              style={styles.modalNameInput}
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Frame Name..."
              placeholderTextColor={colors.subText}
            />
            <Pressable style={styles.modalSaveBtn} onPress={saveCustomFrame}>
              <Text style={styles.modalSaveBtnText}>{editingCustomId ? 'UPDATE' : 'SAVE'}</Text>
            </Pressable>
          </View>

          <View style={styles.canvasStage}>
            <View style={styles.canvasToolbarTop}>
              <Text style={styles.canvasHint}>Tap & drag any item on canvas</Text>
              <View style={styles.canvasMiniRow}>
                <Pressable
                  style={[styles.canvasMiniBtn, showGrid && styles.canvasMiniBtnActive]}
                  onPress={() => setShowGrid(g => !g)}
                >
                  <Icon name="grid-outline" size={13} color={showGrid ? '#FFFFFF' : colors.text} />
                  <Text style={[styles.canvasMiniText, showGrid && { color: '#FFFFFF' }]}>Grid</Text>
                </Pressable>
                <Pressable
                  style={styles.canvasMiniBtn}
                  onPress={() => {
                    setCanvasConfig(createPresetCanvas('blank'));
                    setSelectedElId(null);
                  }}
                >
                  <Icon name="refresh-outline" size={13} color={colors.text} />
                  <Text style={styles.canvasMiniText}>Clear</Text>
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.canvasFrameWrap,
                {
                  width: canvasPx,
                  height: canvasPx,
                  borderRadius:
                    draftCornerShape === 'sharp' ? 4 : draftCornerShape === 'pill' ? 18 : 12,
                },
              ]}
            >
              <FrameThumbnail
                frame={draftFramePreview}
                business={selectedBusiness}
                customTitle={previewTitle}
                customPhone={previewPhone}
                customEmail={previewEmail}
                customAddress={previewAddress}
                height={canvasPx}
              />
              {showGrid && (
                <View style={styles.gridOverlay} pointerEvents="none">
                  <View style={styles.gridLineV1} />
                  <View style={styles.gridLineV2} />
                  <View style={styles.gridLineH1} />
                  <View style={styles.gridLineH2} />
                </View>
              )}
              <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedElId(null)} />
              {canvasConfig.elements.map(el => (
                <DraggableElementBox
                  key={`drag - ${el.id} `}
                  element={el}
                  selected={el.id === selectedElId}
                  canvasSize={canvasPx}
                  accentColor={colors.accent}
                  onSelect={handleSelectCanvasEl}
                  onMove={handleMoveCanvasEl}
                />
              ))}
            </View>
          </View>

          <View style={styles.studioTabBar}>
            {(
              [
                { id: 'templates', label: 'Templates', icon: 'albums-outline' },
                { id: 'add', label: 'Add', icon: 'add-circle-outline' },
                { id: 'border', label: 'Border', icon: 'scan-outline' },
                { id: 'edit', label: 'Edit', icon: 'options-outline' },
                { id: 'layers', label: 'Layers', icon: 'layers-outline' },
              ] as const
            ).map(tab => {
              const active = studioTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  style={[styles.studioTab, active && styles.studioTabActive]}
                  onPress={() => setStudioTab(tab.id)}
                >
                  <Icon name={tab.icon} size={17} color={active ? colors.accent : colors.subText} />
                  <Text style={[styles.studioTabText, active && styles.studioTabTextActive]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* TAB 1: VISUAL STARTER FRAME TEMPLATES */}
            {studioTab === 'templates' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Choose Starter Frame Design</Text>
                <View style={styles.presetGrid}>
                  {presetPreviewFrames.map(p => (
                    <Pressable
                      key={p.id}
                      style={styles.presetPreviewCard}
                      onPress={() => {
                        const preset = createPresetCanvas(p.id);
                        setCanvasConfig(preset);
                        setSelectedElId(preset.elements[0]?.id ?? null);
                      }}
                    >
                      <View style={{ width: '100%' }}>
                        <FrameThumbnail
                          frame={p.frame}
                          business={selectedBusiness}
                          customTitle={previewTitle}
                          customPhone={previewPhone}
                          customEmail={previewEmail}
                          customAddress={previewAddress}
                          height={84}
                        />
                      </View>
                      <Text style={styles.presetPreviewLabel} numberOfLines={1}>
                        {p.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.bizCardInfo}>
                  <Text style={styles.fieldLabel}>Fetched Business Data</Text>
                  <Text style={styles.businessSummaryDetail}>
                    Name: {previewTitle || 'Not set'} | Phone: {previewPhone || 'Not set'}
                  </Text>
                  <Text style={styles.businessSummaryDetail}>
                    Email: {previewEmail || 'Not set'} | Address: {previewAddress || 'Not set'}
                  </Text>
                </View>
              </View>
            )}

            {/* TAB 2: ADD ELEMENTS */}
            {studioTab === 'add' && (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Type & Add Custom Text</Text>
                  <View style={styles.quickAddRow}>
                    <TextInput
                      style={[styles.textInput, { flex: 1 }]}
                      value={quickCustomText}
                      onChangeText={setQuickCustomText}
                      placeholder="Type custom text here..."
                      placeholderTextColor={colors.subText}
                    />
                    <Pressable
                      style={styles.quickAddBtn}
                      onPress={() => {
                        addCanvasElement('text', undefined, quickCustomText);
                        setQuickCustomText('');
                      }}
                    >
                      <Icon name="add" size={16} color="#FFFFFF" />
                      <Text style={styles.quickAddBtnText}>Add</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Add Business Fields & Logo</Text>
                  <View style={styles.chipRow}>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('logo')}>
                      <Icon name="image-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Logo</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('brandTitle')}>
                      <Icon name="business-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Brand Name</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('phone')}>
                      <Icon name="call-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Phone</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('email')}>
                      <Icon name="mail-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Email</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('address')}>
                      <Icon name="location-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Address</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('text')}>
                      <Icon name="text-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Custom Text</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Add Shapes & Strips</Text>
                  <View style={styles.chipRow}>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('rect')}>
                      <Icon name="square-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Box / Strip</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('circle')}>
                      <Icon name="ellipse-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Circle</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('triangle')}>
                      <Icon name="triangle-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Triangle</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('ribbon')}>
                      <Icon name="ribbon-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Ribbon</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('wave')}>
                      <Icon name="water-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Wave</Text>
                    </Pressable>
                    <Pressable style={styles.chip} onPress={() => addCanvasElement('line')}>
                      <Icon name="remove-outline" size={14} color={colors.text} />
                      <Text style={styles.chipText}>+ Line</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Add Vector Icons</Text>
                  <View style={styles.chipRow}>
                    {(
                      [
                        { id: 'phone', label: 'Phone', icon: 'call' },
                        { id: 'mail', label: 'Mail', icon: 'mail' },
                        { id: 'location', label: 'Location', icon: 'location' },
                        { id: 'globe', label: 'Web', icon: 'globe' },
                        { id: 'star', label: 'Star', icon: 'star' },
                        { id: 'heart', label: 'Heart', icon: 'heart' },
                      ] as const
                    ).map(ic => (
                      <Pressable key={ic.id} style={styles.chip} onPress={() => addCanvasElement('icon', ic.id)}>
                        <Icon name={ic.icon} size={13} color={colors.accent} />
                        <Text style={styles.chipText}>+ {ic.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </>
            )}

            {/* TAB 3: BORDER DESIGNER */}
            {studioTab === 'border' && (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Border Design Style (14 Styles)</Text>
                  <View style={styles.chipRow}>
                    {BORDER_STYLE_OPTIONS.map(opt => {
                      const active = canvasConfig.border.style === opt.id;
                      return (
                        <Pressable
                          key={opt.id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => updateBorder({ style: opt.id })}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Primary Border Color</Text>
                  <View style={styles.swatchRow}>
                    {COLOR_SWATCHES.map(hex => {
                      const active = canvasConfig.border.color.toUpperCase() === hex.toUpperCase();
                      return (
                        <Pressable
                          key={`b1 - ${hex} `}
                          style={[styles.swatch, { backgroundColor: hex, borderColor: colors.border }, active && styles.swatchActive]}
                          onPress={() => updateBorder({ color: hex })}
                        >
                          {active && (
                            <Icon name="checkmark" size={13} color={hex === '#FFFFFF' || hex === '#FDE68A' ? '#111827' : '#FFFFFF'} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.hexInputRow}>
                    <View
                      style={[
                        styles.hexPreviewDot,
                        { backgroundColor: isValidHex(canvasConfig.border.color) ? canvasConfig.border.color : '#DC2626' },
                      ]}
                    />
                    <TextInput
                      style={styles.hexInput}
                      value={canvasConfig.border.color}
                      onChangeText={val => updateBorder({ color: val })}
                      placeholder="#DC2626"
                      placeholderTextColor={colors.subText}
                      autoCapitalize="characters"
                      maxLength={7}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Secondary Border Color</Text>
                  <View style={styles.swatchRow}>
                    {COLOR_SWATCHES.map(hex => {
                      const active = canvasConfig.border.secondaryColor.toUpperCase() === hex.toUpperCase();
                      return (
                        <Pressable
                          key={`b2 - ${hex} `}
                          style={[styles.swatch, { backgroundColor: hex, borderColor: colors.border }, active && styles.swatchActive]}
                          onPress={() => updateBorder({ secondaryColor: hex })}
                        >
                          {active && (
                            <Icon name="checkmark" size={13} color={hex === '#FFFFFF' || hex === '#FDE68A' ? '#111827' : '#FFFFFF'} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Border Thickness</Text>
                  <View style={styles.chipRow}>
                    {BORDER_WIDTH_OPTIONS.map(opt => {
                      const active = Math.abs(canvasConfig.border.width - opt.value) < 0.1;
                      return (
                        <Pressable
                          key={opt.label}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => updateBorder({ width: opt.value })}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Border Inset / Padding</Text>
                  <View style={styles.chipRow}>
                    {BORDER_INSET_OPTIONS.map(opt => {
                      const active = Math.abs(canvasConfig.border.inset - opt.value) < 0.2;
                      return (
                        <Pressable
                          key={opt.label}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => updateBorder({ inset: opt.value })}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Frame Corner Shape</Text>
                  <View style={styles.chipRow}>
                    {CORNER_OPTIONS.map(opt => {
                      const active = draftCornerShape === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setDraftCornerShape(opt.value)}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            )}

            {/* TAB 4: EDIT SELECTED ELEMENT */}
            {studioTab === 'edit' &&
              (!selectedElement ? (
                <View style={styles.emptyInspector}>
                  <Icon name="hand-left-outline" size={36} color={colors.subText} />
                  <Text style={styles.emptyInspectorText}>
                    Tap any element on the canvas (or choose from Layers) to edit its size, color, position, or text.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Editing: {selectedElement.label}</Text>
                    <View style={styles.chipRow}>
                      <Pressable style={styles.chip} onPress={duplicateSelectedEl}>
                        <Icon name="copy-outline" size={14} color={colors.text} />
                        <Text style={styles.chipText}>Duplicate</Text>
                      </Pressable>
                      <Pressable style={styles.chip} onPress={() => moveLayerOrder(selectedElement.id, 'up')}>
                        <Icon name="arrow-up" size={14} color={colors.text} />
                        <Text style={styles.chipText}>Front</Text>
                      </Pressable>
                      <Pressable style={styles.chip} onPress={() => moveLayerOrder(selectedElement.id, 'down')}>
                        <Icon name="arrow-down" size={14} color={colors.text} />
                        <Text style={styles.chipText}>Back</Text>
                      </Pressable>
                      <Pressable style={[styles.chip, { borderColor: colors.danger }]} onPress={() => deleteElementById(selectedElement.id)}>
                        <Icon name="trash-outline" size={14} color={colors.danger} />
                        <Text style={[styles.chipText, { color: colors.danger }]}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>

                  {(selectedElement.type === 'text' ||
                    selectedElement.type === 'brandTitle' ||
                    selectedElement.type === 'phone' ||
                    selectedElement.type === 'email' ||
                    selectedElement.type === 'address') && (
                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Text Content (leave empty for business auto-fill)</Text>
                        <TextInput
                          style={styles.textInput}
                          value={selectedElement.text ?? ''}
                          onChangeText={val =>
                            updateSelectedEl({
                              text: val,
                              label: val.trim() ? val.trim().slice(0, 18) : selectedElement.label,
                            })
                          }
                          placeholder="Auto from business profile..."
                          placeholderTextColor={colors.subText}
                        />
                        <View style={styles.chipRow}>
                          {(
                            [
                              { id: 'start', label: 'Left' },
                              { id: 'middle', label: 'Center' },
                              { id: 'end', label: 'Right' },
                            ] as const
                          ).map(a => {
                            const active = (selectedElement.align ?? 'middle') === a.id;
                            return (
                              <Pressable
                                key={a.id}
                                style={[styles.chip, active && styles.chipActive]}
                                onPress={() => updateSelectedEl({ align: a.id })}
                              >
                                <Text style={[styles.chipText, active && styles.chipTextActive]}>{a.label}</Text>
                              </Pressable>
                            );
                          })}
                          <Pressable
                            style={[styles.chip, selectedElement.bold !== false && styles.chipActive]}
                            onPress={() => updateSelectedEl({ bold: selectedElement.bold === false })}
                          >
                            <Text style={[styles.chipText, selectedElement.bold !== false && styles.chipTextActive]}>
                              Bold
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    )}

                  {selectedElement.type !== 'logo' && (
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>Color</Text>
                      <View style={styles.swatchRow}>
                        {COLOR_SWATCHES.map(hex => {
                          const active = selectedElement.color.toUpperCase() === hex.toUpperCase();
                          return (
                            <Pressable
                              key={`elc - ${hex} `}
                              style={[styles.swatch, { backgroundColor: hex, borderColor: colors.border }, active && styles.swatchActive]}
                              onPress={() => updateSelectedEl({ color: hex })}
                            >
                              {active && (
                                <Icon name="checkmark" size={13} color={hex === '#FFFFFF' || hex === '#FDE68A' ? '#111827' : '#FFFFFF'} />
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                      <View style={styles.hexInputRow}>
                        <View
                          style={[
                            styles.hexPreviewDot,
                            { backgroundColor: isValidHex(selectedElement.color) ? selectedElement.color : '#1E293B' },
                          ]}
                        />
                        <TextInput
                          style={styles.hexInput}
                          value={selectedElement.color}
                          onChangeText={val => updateSelectedEl({ color: val })}
                          placeholder="#FFFFFF"
                          placeholderTextColor={colors.subText}
                          autoCapitalize="characters"
                          maxLength={7}
                        />
                      </View>
                    </View>
                  )}

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>
                      Position (X: {Math.round(selectedElement.x)}%, Y: {Math.round(selectedElement.y)}%)
                    </Text>
                    <View style={styles.nudgeWrap}>
                      <View style={styles.nudgePad}>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ x: selectedElement.x - 1 })}>
                          <Icon name="chevron-back" size={16} color={colors.text} />
                        </Pressable>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ x: selectedElement.x + 1 })}>
                          <Icon name="chevron-forward" size={16} color={colors.text} />
                        </Pressable>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ y: selectedElement.y - 1 })}>
                          <Icon name="chevron-up" size={16} color={colors.text} />
                        </Pressable>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ y: selectedElement.y + 1 })}>
                          <Icon name="chevron-down" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <View style={styles.stepperRow}>
                      <Text style={styles.stepperLabel}>Width</Text>
                      <View style={styles.stepperControls}>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ w: Math.max(4, selectedElement.w - 3) })}>
                          <Icon name="remove" size={16} color={colors.text} />
                        </Pressable>
                        <Text style={styles.stepperVal}>{Math.round(selectedElement.w)}%</Text>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ w: Math.min(100, selectedElement.w + 3) })}>
                          <Icon name="add" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.stepperRow}>
                      <Text style={styles.stepperLabel}>Height</Text>
                      <View style={styles.stepperControls}>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ h: Math.max(2, selectedElement.h - 2) })}>
                          <Icon name="remove" size={16} color={colors.text} />
                        </Pressable>
                        <Text style={styles.stepperVal}>{Math.round(selectedElement.h)}%</Text>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ h: Math.min(100, selectedElement.h + 2) })}>
                          <Icon name="add" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>

                    {(selectedElement.type === 'text' ||
                      selectedElement.type === 'brandTitle' ||
                      selectedElement.type === 'phone' ||
                      selectedElement.type === 'email' ||
                      selectedElement.type === 'address') && (
                        <View style={styles.stepperRow}>
                          <Text style={styles.stepperLabel}>Font Size</Text>
                          <View style={styles.stepperControls}>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() => updateSelectedEl({ fontSize: Math.max(1.6, (selectedElement.fontSize ?? 2.8) - 0.3) })}
                            >
                              <Icon name="remove" size={16} color={colors.text} />
                            </Pressable>
                            <Text style={styles.stepperVal}>{(selectedElement.fontSize ?? 2.8).toFixed(1)}</Text>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() => updateSelectedEl({ fontSize: Math.min(8, (selectedElement.fontSize ?? 2.8) + 0.3) })}
                            >
                              <Icon name="add" size={16} color={colors.text} />
                            </Pressable>
                          </View>
                        </View>
                      )}

                    {(selectedElement.type === 'rect' || selectedElement.type === 'logo') && (
                      <View style={styles.stepperRow}>
                        <Text style={styles.stepperLabel}>Corner Radius</Text>
                        <View style={styles.stepperControls}>
                          <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ radius: Math.max(0, (selectedElement.radius ?? 0) - 1) })}>
                            <Icon name="remove" size={16} color={colors.text} />
                          </Pressable>
                          <Text style={styles.stepperVal}>{selectedElement.radius ?? 0}</Text>
                          <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ radius: Math.min(20, (selectedElement.radius ?? 0) + 1) })}>
                            <Icon name="add" size={16} color={colors.text} />
                          </Pressable>
                        </View>
                      </View>
                    )}

                    <View style={styles.stepperRow}>
                      <Text style={styles.stepperLabel}>Rotation</Text>
                      <View style={styles.stepperControls}>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ rotation: (selectedElement.rotation ?? 0) - 15 })}>
                          <Icon name="remove" size={16} color={colors.text} />
                        </Pressable>
                        <Text style={styles.stepperVal}>{selectedElement.rotation ?? 0}°</Text>
                        <Pressable style={styles.stepperBtn} onPress={() => updateSelectedEl({ rotation: (selectedElement.rotation ?? 0) + 15 })}>
                          <Icon name="add" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.stepperRow}>
                      <Text style={styles.stepperLabel}>Opacity</Text>
                      <View style={styles.stepperControls}>
                        <Pressable
                          style={styles.stepperBtn}
                          onPress={() =>
                            updateSelectedEl({
                              opacity: Math.max(0.1, Math.round(((selectedElement.opacity ?? 1) - 0.15) * 100) / 100),
                            })
                          }
                        >
                          <Icon name="remove" size={16} color={colors.text} />
                        </Pressable>
                        <Text style={styles.stepperVal}>{Math.round((selectedElement.opacity ?? 1) * 100)}%</Text>
                        <Pressable
                          style={styles.stepperBtn}
                          onPress={() =>
                            updateSelectedEl({
                              opacity: Math.min(1, Math.round(((selectedElement.opacity ?? 1) + 0.15) * 100) / 100),
                            })
                          }
                        >
                          <Icon name="add" size={16} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </>
              ))}

            {/* TAB 5: LAYERS */}
            {studioTab === 'layers' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Canvas Layers ({canvasConfig.elements.length})</Text>
                {canvasConfig.elements.length === 0 ? (
                  <View style={styles.emptyInspector}>
                    <Text style={styles.emptyInspectorText}>
                      Canvas is empty. Use the Add tab to place shapes, borders, text, or your logo.
                    </Text>
                  </View>
                ) : (
                  [...canvasConfig.elements].reverse().map(el => {
                    const active = el.id === selectedElId;
                    return (
                      <Pressable
                        key={`lay - ${el.id} `}
                        style={[styles.layerItem, active && styles.layerItemActive]}
                        onPress={() => handleSelectCanvasEl(el.id)}
                      >
                        <Icon name="layers-outline" size={16} color={active ? colors.accent : colors.subText} />
                        <Text style={styles.layerName} numberOfLines={1}>{el.label}</Text>
                        <Pressable style={styles.miniActionBtn} onPress={() => moveLayerOrder(el.id, 'up')}>
                          <Icon name="arrow-up" size={13} color={colors.text} />
                        </Pressable>
                        <Pressable style={styles.miniActionBtn} onPress={() => moveLayerOrder(el.id, 'down')}>
                          <Icon name="arrow-down" size={13} color={colors.text} />
                        </Pressable>
                        <Pressable style={styles.miniActionBtn} onPress={() => deleteElementById(el.id)}>
                          <Icon name="trash-outline" size={13} color={colors.danger} />
                        </Pressable>
                      </Pressable>
                    );
                  })
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
