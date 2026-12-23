
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  PanResponder,
  useWindowDimensions,
  type TextStyle,
  Keyboard,
  Modal,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Switch,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { captureRef } from 'react-native-view-shot';
import Video from 'react-native-video';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import Share from 'react-native-share';
import ImageEditor from '@react-native-community/image-editor';
import { SvgUri } from 'react-native-svg';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { getUser } from '../api/auth';
import { getBusinesses, getActiveBusiness } from '../api/business';
import API, { tokenStorage } from '../api/api';
import {
  checkCanDownload,
  recordImageDownload,
  getSubscriptionStatus,
} from '../utils/subscription';
import SubscriptionModal from '../Subscription/SubscriptionModal';
import {
  requestCameraPermission,
  requestImageMediaPermission,
  requestStorageSavePermission,
} from '../utils/permissions';

import FramesScreen, {
  ArtisticFrameCanvas,
  BUSINESS_FRAMES,
  FrameThumbnail,
  getDefaultFrameSlots,
  resolveSavedFrames,
  SAVED_FOOTER_META_KEY,
  type BusinessFrame,
  type EditableFrameField,
  type FooterMeta,
  type FrameFieldKey,
  type FrameFieldSlot,
  type FrameLayoutOverrides,
} from '../Profile/FramesScreen';
import { exportEditedVideo } from '../api/templates';
import { downloadRemoteMediaToCache } from '../utils/remoteMedia';
import type { Business } from '../Profile/BusinessDetailsScreen';
import type { Template } from './templates';

import BackgroundScreen from './BackgroundScreen';
import StickerScreen from './StickerScreen';
import type { Sticker } from './Sticker';
import { getBackgroundById } from './backgrounds';
import {
  SVG_ACCENT_PRESETS,
  SVG_COLOR_PRESETS,
  SVG_TEMPLATES,
  SvgTemplateArtwork,
  SvgTemplatePreview,
  buildEditableTextsForSvgTemplate,
  getSvgTemplateById,
  type SvgCategoryKey,
  type SvgTemplateDef,
} from './svgTemplateList';

import { type CanvasLayer } from './components/LayerManagerModal';
import {
  type WatermarkConfig,
  type WatermarkPosition,
} from './components/WatermarkModal';
import DraftsListModal from './components/DraftsListModal';
import AudioPanel, { type AudioTrack } from './components/AudioPanel';

type ThemeModeValue = Parameters<ReturnType<typeof useTheme>['setMode']>[0];

const LIGHT_MODE = 'light' as unknown as ThemeModeValue;
const DARK_MODE = 'dark' as unknown as ThemeModeValue;

const APP_NAME = 'Digital Content';
const APP_DOWNLOAD_URL =
  'https://play.google.com/store/apps/details?id=YOUR.PACKAGE.NAME';

const buildShareMessage = () =>
  `Aa post ${APP_NAME} ma banavayo chhe.App download karo: ${APP_DOWNLOAD_URL} `;

const draftsKey = (uid: string) => `@digitalpost_drafts_v1_${uid} `;
const downloadsKey = (uid: string) => `@digitalpost_downloads_v1_${uid} `;
const CURRENT_USER_KEY = '@digitalpost_current_user_id';

let currentUserId = '';

export const setCurrentUserId = async (uid: string) => {
  currentUserId = uid;
  if (uid) {
    await AsyncStorage.setItem(CURRENT_USER_KEY, uid);
  } else {
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
  }
};

export const loadCurrentUserId = async (): Promise<string> => {
  const stored = (await AsyncStorage.getItem(CURRENT_USER_KEY)) ?? '';
  currentUserId = stored;
  return currentUserId;
};

const getCurrentDraftsKey = () => draftsKey(currentUserId || 'guest');
const getCurrentDownloadsKey = () => downloadsKey(currentUserId || 'guest');

export const TEXT_BOX_WIDTH = 0.82;

export type CanvasText = {
  id: string;
  value: string;
  x: number;
  y: number;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  fontWeight?: TextStyle['fontWeight'];
  fontStyle?: 'normal' | 'italic';
  textDecorationLine?:
  | 'none'
  | 'underline'
  | 'line-through'
  | 'underline line-through';
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  letterSpacing?: number;
  textShadow?: boolean;
  backgroundColor?: string;
  opacity?: number;
  rotation?: number;
  align?: TextStyle['textAlign'];
  isLocked?: boolean;
  isHidden?: boolean;
};

export type CanvasSticker = {
  id: string;
  emoji: string;
  text?: string;
  url?: string;
  x: number;
  y: number;
  size: number;
  rotation?: number;
  opacity?: number;
  isLocked?: boolean;
  isHidden?: boolean;
};

export type CanvasLogoConfig = {
  enabled: boolean;
  uri: string | null;
  x: number;
  y: number;
  size: number;
  opacity: number;
  rotation: number;
  isLocked?: boolean;
  isHidden?: boolean;
};

export type PostFrameInstance = {
  id: string;
  name: string;
  texts: CanvasText[];
  posterImage: string | null;
  background: string;
  backgroundId: string | null;
  frameId: string | null;
  frameData?: BusinessFrame | null;
  frameLayoutOverrides?: FrameLayoutOverrides;
  stickers: CanvasSticker[];
  logoConfig?: CanvasLogoConfig;
  watermarkConfig?: WatermarkConfig;
};

export type PhotoFilterId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'moody'
  | 'rose'
  | 'softDark';

export type DraftState = {
  texts: CanvasText[];
  posterImage: string | null;
  background: string;
  backgroundId?: string | null;
  frameId: string | null;
  frameData?: BusinessFrame | null;
  frameLayoutOverrides?: FrameLayoutOverrides;
  template: Record<string, any> | null;
  svgTemplateId?: string | null;
  svgPrimaryColor?: string | null;
  svgAccentColor?: string | null;
  watermarkOn?: boolean;
  watermarkUri?: string | null;
  watermarkConfig?: WatermarkConfig;
  stickers?: CanvasSticker[];
  logoConfig?: CanvasLogoConfig;
  audioTrack?: AudioTrack | null;
  framesList?: PostFrameInstance[];
  currentFrameIndex?: number;
  canvasAspect?: number;
  photoFilter?: PhotoFilterId;
  photoOpacity?: number;
};

export type Draft = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  state: DraftState;
};

export type Download = {
  id: string;
  title: string;
  createdAt: number;
  uri: string;
  data?: DraftState;
};

export const makeId = () =>
  `${Date.now()} -${Math.random().toString(36).slice(2, 9)} `;

const titleFromTexts = (texts: CanvasText[]) => {
  const first = texts.map(txt => txt.value.trim()).find(Boolean);
  return first ? first.slice(0, 40) : 'Untitled post';
};

async function readList<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeList<T>(key: string, list: T[]) {
  await AsyncStorage.setItem(key, JSON.stringify(list));
}

export const getDrafts = async () => {
  await loadCurrentUserId();
  return readList<Draft>(getCurrentDraftsKey());
};

export const getDownloads = async () => {
  await loadCurrentUserId();
  return readList<Download>(getCurrentDownloadsKey());
};

export async function saveDraftRecord(draft: Draft) {
  const list = await getDrafts();
  const index = list.findIndex(d => d.id === draft.id);
  if (index >= 0) list[index] = draft;
  else list.unshift(draft);
  await writeList(getCurrentDraftsKey(), list);
}

export async function deleteDraft(id: string) {
  const list = await getDrafts();
  await writeList(
    getCurrentDraftsKey(),
    list.filter(d => d.id !== id),
  );
}

export async function addDownload(item: Download) {
  const list = await getDownloads();
  await writeList(getCurrentDownloadsKey(), [item, ...list]);
}

export async function deleteDownload(id: string) {
  const list = await getDownloads();
  await writeList(
    getCurrentDownloadsKey(),
    list.filter(d => d.id !== id),
  );
}

export type ToolType = 'photo' | 'video' | 'logo' | 'i2v' | 'card';

type ToolKey =
  | 'Templates'
  | 'Frame'
  | 'Text'
  | 'Image'
  | 'Audio'
  | 'Stickers'
  | 'Background'
  | 'Crop'
  | 'PostCraft';

type Props = {
  onBack?: () => void;
  type?: ToolType;
  template?: Template;
  initialDraft?: Draft | null;
};

const TOOLS: { key: ToolKey; icon: string; label?: string }[] = [
  { key: 'Templates', icon: 'albums-outline' },
  { key: 'Frame', icon: 'scan-outline' },
  { key: 'Text', icon: 'text-outline' },
  { key: 'Image', icon: 'image-outline' },
  { key: 'Audio', icon: 'volume-high-outline' },
  { key: 'Stickers', icon: 'happy-outline' },
  { key: 'Background', icon: 'color-palette-outline' },
  { key: 'Crop', icon: 'crop-outline' },
  { key: 'PostCraft', icon: 'sparkles-outline', label: 'Post Craft' },
];

const TEXT_COLORS = [
  '#FFFFFF',
  '#F8FAFC',
  '#CBD5E1',
  '#475569',
  '#111827',
  '#000000',
  '#7C3AED',
  '#9333EA',
  '#EC4899',
  '#F43F5E',
  '#DC2626',
  '#EA580C',
  '#F59E0B',
  '#FACC15',
  '#84CC16',
  '#10B981',
  '#059669',
  '#14B8A6',
  '#06B6D4',
  '#3B82F6',
  '#2563EB',
  '#1D4ED8',
  '#D4AF37',
  '#92400E',
];

const TEXT_BG_COLORS: { label: string; value: string }[] = [
  { label: 'None', value: 'transparent' },
  { label: 'Dark', value: 'rgba(17,24,39,0.78)' },
  { label: 'Light', value: 'rgba(255,255,255,0.86)' },
  { label: 'Purple', value: '#7C3AED' },
  { label: 'Blue', value: '#2563EB' },
  { label: 'Red', value: '#DC2626' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Green', value: '#059669' },
  { label: 'Pink', value: '#DB2777' },
  { label: 'Black', value: '#000000' },
  { label: 'White', value: '#FFFFFF' },
];

const WATERMARK_POSITIONS: { key: WatermarkPosition; label: string }[] = [
  { key: 'top_left', label: 'Top Left' },
  { key: 'top_right', label: 'Top Right' },
  { key: 'center', label: 'Center' },
  { key: 'bottom_left', label: 'Bottom Left' },
  { key: 'bottom_right', label: 'Bottom Right' },
];

const WATERMARK_COLORS = [
  '#6B7280',
  '#9CA3AF',
  '#FFFFFF',
  '#111827',
  '#7C3AED',
  '#2563EB',
  '#DC2626',
  '#059669',
  '#D97706',
  '#EC4899',
];

const FONT_STYLE_PRESETS: {
  id: string;
  label: string;
  fontFamily?: string;
  fontWeight?: TextStyle['fontWeight'];
  letterSpacing?: number;
}[] = [
    {
      id: 'modern',
      label: 'Modern',
      fontFamily: Platform.select({ ios: 'System', android: 'sans-serif-medium' }),
      fontWeight: '700',
      letterSpacing: 0,
    },
    {
      id: 'classic',
      label: 'Classic',
      fontFamily: Platform.select({ ios: 'Georgia', android: 'serif' }),
      fontWeight: '700',
      letterSpacing: 0.4,
    },
    {
      id: 'mono',
      label: 'Mono',
      fontFamily: Platform.select({ ios: 'Courier New', android: 'monospace' }),
      fontWeight: '700',
      letterSpacing: 0.5,
    },
    {
      id: 'condensed',
      label: 'Compact',
      fontFamily: Platform.select({
        ios: 'AvenirNextCondensed-DemiBold',
        android: 'sans-serif-condensed',
      }),
      fontWeight: '800',
      letterSpacing: 0.6,
    },
    {
      id: 'light',
      label: 'Elegant',
      fontFamily: Platform.select({
        ios: 'HelveticaNeue-Light',
        android: 'sans-serif-light',
      }),
      fontWeight: '400',
      letterSpacing: 1.5,
    },
    {
      id: 'impact',
      label: 'Bold Pop',
      fontFamily: Platform.select({ ios: 'System', android: 'sans-serif-black' }),
      fontWeight: '900',
      letterSpacing: -0.3,
    },
  ];

const FONT_SIZE_PRESETS = [14, 18, 22, 28, 36, 44];

const ASPECT_RATIOS: { label: string; ratio: number; icon: string }[] = [
  { label: '4:5 Post', ratio: 0.8, icon: 'tablet-portrait-outline' },
  { label: '1:1 Square', ratio: 1.0, icon: 'square-outline' },
  { label: '9:16 Story', ratio: 0.5625, icon: 'phone-portrait-outline' },
  { label: '4:3 Classic', ratio: 1.333, icon: 'browsers-outline' },
  { label: '16:9 Wide', ratio: 1.777, icon: 'tv-outline' },
];

const PHOTO_FILTERS: { id: PhotoFilterId; label: string; overlay: string }[] = [
  { id: 'none', label: 'Original', overlay: 'transparent' },
  { id: 'warm', label: 'Warm', overlay: 'rgba(245, 158, 11, 0.18)' },
  { id: 'cool', label: 'Cool', overlay: 'rgba(59, 130, 246, 0.18)' },
  { id: 'vintage', label: 'Vintage', overlay: 'rgba(146, 64, 14, 0.24)' },
  { id: 'moody', label: 'Moody', overlay: 'rgba(15, 23, 42, 0.35)' },
  { id: 'rose', label: 'Rose', overlay: 'rgba(236, 72, 153, 0.16)' },
  { id: 'softDark', label: 'Contrast', overlay: 'rgba(0, 0, 0, 0.25)' },
];

const QUICK_CAPTIONS = [
  'Grand Opening! 🎉',
  'Special Offer 50% OFF',
  'Happy Festival ✨',
  'New Collection Out Now',
  'Contact Us Today',
  'Limited Time Deal 🔥',
];

const LIGHT_BACKGROUND = '#FFFFFF';
const DARK_BACKGROUND = '#111827';
const DEFAULT_BACKGROUND = LIGHT_BACKGROUND;
const PURPLE_COLOR = '#7C3AED';
const DELETE_COLOR = '#DC2626';
const DEFAULT_CANVAS_ASPECT = 0.8;
const MIN_CROP_SIZE = 0.08;
const FRAME_FOOTER_HEIGHT_RATIO = 0.13;

const FRAME_FIELD_LABELS: Record<FrameFieldKey, string> = {
  logo: 'Logo',
  brandTitle: 'Brand Name',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
};

const FRAME_ALL_FIELDS: FrameFieldKey[] = [
  'logo',
  'brandTitle',
  'phone',
  'email',
  'address',
];

const getBusinessAddressText = (business?: Business | null): string => {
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

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const templateTexts = (): CanvasText[] => [];

const toFileUri = (uri: string) =>
  uri.startsWith('file://') ? uri : `file://${uri}`;

const toImageSource = (uri: string) => {
  const clean = uri?.trim();
  if (!clean) return '';
  if (/^(https?:|file:|data:|content:|ph:|assets-library:)/.test(clean)) {
    return clean;
  }
  if (/^\/(data|storage|var|Users|private|mnt|sdcard)\//.test(clean)) {
    return `file://${clean}`;
  }
  const base = (API.defaults.baseURL ?? '').replace(/\/api\/?$/, '');
  return `${base}${clean.startsWith('/') ? '' : '/'}${clean}`;
};

const GLASS_OPACITY = 0.93;
const GLASS_BLUR = 0;
const GLASS_TINT = 'rgba(255,255,255,0.10)';
const BACKGROUND_OVERLAY = 'rgba(0,0,0,0.15)';

const canvasStyles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  fillImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  templateImageGlassOn: {
    opacity: GLASS_OPACITY,
  },
  textWrap: {
    position: 'absolute',
    zIndex: 999,
  },
  textInner: {
    zIndex: 999,
  },
  canvasText: {
    width: '100%',
    minHeight: 34,
    textAlignVertical: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 0,
  },
  absoluteFill: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  absoluteFillWhite: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  cropCancelBtn: { backgroundColor: '#374151' },
  hiddenAudioPlayer: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
  },
});

function DraggableFrameSlot({
  fieldKey,
  slot,
  canvasWidth,
  canvasHeight,
  isSelected,
  onSelect,
  onDragStart,
  onMove,
}: {
  fieldKey: FrameFieldKey;
  slot: FrameFieldSlot;
  canvasWidth: number;
  canvasHeight: number;
  isSelected: boolean;
  onSelect: (field: FrameFieldKey) => void;
  onDragStart: () => void;
  onMove: (field: FrameFieldKey, x: number, y: number) => void;
}) {
  const startPosRef = useRef({ x: slot.x, y: slot.y });
  const latestRef = useRef({
    fieldKey,
    slot,
    canvasWidth,
    canvasHeight,
    onSelect,
    onDragStart,
    onMove,
  });
  latestRef.current = {
    fieldKey,
    slot,
    canvasWidth,
    canvasHeight,
    onSelect,
    onDragStart,
    onMove,
  };
  const draggedRef = useRef(false);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2,
        onPanResponderGrant: () => {
          const cur = latestRef.current;
          draggedRef.current = false;
          startPosRef.current = { x: cur.slot.x, y: cur.slot.y };
          cur.onSelect(cur.fieldKey);
        },
        onPanResponderMove: (_, gs) => {
          const cur = latestRef.current;
          if (
            !draggedRef.current &&
            (Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2)
          ) {
            draggedRef.current = true;
            cur.onDragStart();
          }
          const dxPct =
            cur.canvasWidth > 0 ? (gs.dx / cur.canvasWidth) * 100 : 0;
          const dyPct =
            cur.canvasHeight > 0 ? (gs.dy / cur.canvasHeight) * 100 : 0;
          const nextX = clamp(
            Math.round((startPosRef.current.x + dxPct) * 10) / 10,
            -5,
            95,
          );
          const nextY = clamp(
            Math.round((startPosRef.current.y + dyPct) * 10) / 10,
            -5,
            96,
          );
          cur.onMove(cur.fieldKey, nextX, nextY);
        },
      }),
    [],
  );

  if (slot.hidden) return null;

  return (
    <View
      {...pan.panHandlers}
      style={{
        position: 'absolute',
        left: `${slot.x}%`,
        top: `${slot.y}%`,
        width: `${Math.max(slot.w, 12)}%`,
        height: `${Math.max(slot.h, 6)}%`,
        borderWidth: isSelected ? 1.5 : 0.8,
        borderStyle: 'dashed',
        borderColor: isSelected ? PURPLE_COLOR : 'rgba(124, 58, 237, 0.35)',
        backgroundColor: isSelected
          ? 'rgba(124, 58, 237, 0.14)'
          : 'rgba(124, 58, 237, 0.03)',
        borderRadius: 4,
      }}
    />
  );
}

type DraggableTextProps = {
  item: CanvasText;
  width: number;
  height: number;
  isSelected: boolean;
  autoFocus: boolean;
  placeholderColor: string;
  onFocus: () => void;
  onDragStart: () => void;
  onChange: (value: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onDelete?: (id: string) => void;
};

function DraggableText({
  item,
  width,
  height,
  isSelected,
  autoFocus,
  placeholderColor,
  onFocus,
  onDragStart,
  onChange,
  onMove,
  onDelete,
}: DraggableTextProps) {
  const [boxH, setBoxH] = useState(40);
  const [boxW, setBoxW] = useState(
    Math.min(
      width * 0.9,
      Math.max(84, (item.value?.length || 6) * (item.fontSize ?? 22) * 0.65 + 32),
    ),
  );
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const latest = useRef({
    item,
    width,
    height,
    boxH,
    boxW,
    onFocus,
    onDragStart,
    onMove,
  });

  latest.current = {
    item,
    width,
    height,
    boxH,
    boxW,
    onFocus,
    onDragStart,
    onMove,
  };

  const origin = useRef({ x: 0, y: 0 });
  const draggedRef = useRef(false);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.item.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.item.isLocked &&
          (Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3),
        onPanResponderGrant: () => {
          const current = latest.current;
          draggedRef.current = false;
          origin.current = {
            x: current.item.x * current.width,
            y: current.item.y * current.height,
          };
          current.onFocus();
        },
        onPanResponderMove: (_, gesture) => {
          const current = latest.current;
          if (
            !draggedRef.current &&
            (Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3)
          ) {
            draggedRef.current = true;
            current.onDragStart();
          }
          const maxX = Math.max(0, current.width - current.boxW);
          const px = clamp(origin.current.x + gesture.dx, 0, maxX);
          const maxY = Math.max(0, current.height - current.boxH);
          const py = clamp(origin.current.y + gesture.dy, 0, maxY);

          current.onMove(
            current.item.id,
            current.width > 0 ? px / current.width : 0,
            current.height > 0 ? py / current.height : 0,
          );
        },
      }),
    [],
  );

  if (item.isHidden) return null;

  const left = clamp(item.x * width, 0, Math.max(0, width - boxW));
  const top = clamp(item.y * height, 0, Math.max(0, height - boxH));

  const transformDisplayValue = (val: string) => {
    if (!val) return '';
    if (item.textTransform === 'uppercase') return val.toUpperCase();
    if (item.textTransform === 'lowercase') return val.toLowerCase();
    if (item.textTransform === 'capitalize') {
      return val.replace(/\b\w/g, char => char.toUpperCase());
    }
    return val;
  };

  return (
    <View
      onLayout={event => {
        const layoutW = event.nativeEvent.layout.width;
        const layoutH = event.nativeEvent.layout.height;
        if (layoutW > 0 && Math.abs(layoutW - boxW) > 3) {
          setBoxW(Math.min(width * 0.95, layoutW));
        }
        if (layoutH > 0 && Math.abs(layoutH - boxH) > 3) {
          setBoxH(layoutH);
        }
      }}
      style={[
        canvasStyles.textWrap,
        {
          left,
          top,
          maxWidth: width * 0.94,
          minWidth: 64,
          borderWidth: isSelected ? 1.5 : 0,
          borderColor: PURPLE_COLOR,
          borderStyle: 'dashed',
          borderRadius: 8,
          padding: 2,
          transform: [{ rotate: `${item.rotation ?? 0}deg` }],
          opacity: item.opacity ?? 1,
        },
      ]}
    >
      <View {...pan.panHandlers} style={canvasStyles.textInner}>
        <TextInput
          ref={inputRef}
          value={transformDisplayValue(item.value)}
          onChangeText={onChange}
          onFocus={onFocus}
          autoFocus={autoFocus}
          multiline
          placeholder=""
          placeholderTextColor={placeholderColor}
          editable={!item.isLocked}
          style={[
            canvasStyles.canvasText,
            {
              color: item.color || '#1E293B',
              fontSize: item.fontSize ?? 22,
              fontFamily: item.fontFamily,
              fontWeight: item.fontWeight ?? '700',
              fontStyle: item.fontStyle ?? 'normal',
              textDecorationLine: item.textDecorationLine ?? 'none',
              letterSpacing: item.letterSpacing ?? 0,
              backgroundColor: item.backgroundColor ?? 'transparent',
              textAlign: item.align ?? 'center',
              ...(item.textShadow
                ? {
                  textShadowColor: 'rgba(0,0,0,0.55)',
                  textShadowOffset: { width: 1, height: 2 },
                  textShadowRadius: 4,
                }
                : {}),
            },
          ]}
        />
      </View>

      {isSelected && !item.isLocked && onDelete && (
        <TouchableOpacity
          onPress={() => onDelete(item.id)}
          style={{
            position: 'absolute',
            top: -10,
            right: -10,
            backgroundColor: '#EF4444',
            borderRadius: 11,
            width: 22,
            height: 22,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            elevation: 4,
          }}
          hitSlop={8}
        >
          <Icon name="close" size={13} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function DraggableSticker({
  item,
  width,
  height,
  isSelected,
  onSelect,
  onDragStart,
  onMove,
  onDelete,
}: {
  item: CanvasSticker;
  width: number;
  height: number;
  isSelected: boolean;
  onSelect: () => void;
  onDragStart: () => void;
  onMove: (id: string, x: number, y: number) => void;
  onDelete: (id: string) => void;
}) {
  const latest = useRef({ item, width, height, onSelect, onDragStart, onMove });
  latest.current = { item, width, height, onSelect, onDragStart, onMove };
  const origin = useRef({ x: 0, y: 0 });
  const draggedRef = useRef(false);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.item.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.item.isLocked &&
          (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
        onPanResponderGrant: () => {
          const cur = latest.current;
          draggedRef.current = false;
          origin.current = {
            x: cur.item.x * cur.width,
            y: cur.item.y * cur.height,
          };
          cur.onSelect();
        },
        onPanResponderMove: (_, gesture) => {
          const cur = latest.current;
          if (
            !draggedRef.current &&
            (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2)
          ) {
            draggedRef.current = true;
            cur.onDragStart();
          }
          const px = clamp(
            origin.current.x + gesture.dx,
            0,
            Math.max(0, cur.width - cur.item.size),
          );
          const py = clamp(
            origin.current.y + gesture.dy,
            0,
            Math.max(0, cur.height - cur.item.size),
          );
          cur.onMove(cur.item.id, px / cur.width, py / cur.height);
        },
      }),
    [],
  );

  if (item.isHidden) return null;

  const left = clamp(item.x * width, 0, Math.max(0, width - item.size));
  const top = clamp(item.y * height, 0, Math.max(0, height - item.size));

  return (
    <View
      {...pan.panHandlers}
      style={{
        position: 'absolute',
        left,
        top,
        width: item.size,
        height: item.size,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: item.opacity ?? 1,
        borderWidth: isSelected ? 1.5 : 0,
        borderColor: PURPLE_COLOR,
        borderStyle: 'dashed',
        borderRadius: 8,
        transform: [{ rotate: `${item.rotation ?? 0}deg` }],
      }}
    >
      {item.url ? (
        item.url.endsWith('.svg') ||
          item.url.includes('.svg') ||
          item.url.includes('api.iconify.design') ? (
          <SvgUri width={item.size} height={item.size} uri={item.url} />
        ) : (
          <Image
            source={{ uri: item.url }}
            style={{ width: item.size, height: item.size }}
            resizeMode="contain"
          />
        )
      ) : (
        <Text style={{ fontSize: item.size * 0.75, textAlign: 'center' }}>
          {item.emoji}
        </Text>
      )}
      {isSelected && !item.isLocked && (
        <TouchableOpacity
          onPress={() => onDelete(item.id)}
          style={{
            position: 'absolute',
            top: -8,
            right: -8,
            backgroundColor: '#EF4444',
            borderRadius: 10,
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          hitSlop={8}
        >
          <Icon name="close" size={12} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function DraggableLogo({
  config,
  width,
  height,
  isSelected,
  onSelect,
  onDragStart,
  onMove,
  onDelete,
}: {
  config: CanvasLogoConfig;
  width: number;
  height: number;
  isSelected: boolean;
  onSelect: () => void;
  onDragStart: () => void;
  onMove: (x: number, y: number) => void;
  onDelete: () => void;
}) {
  const latest = useRef({ config, width, height, onSelect, onDragStart, onMove });
  latest.current = { config, width, height, onSelect, onDragStart, onMove };
  const origin = useRef({ x: 0, y: 0 });
  const draggedRef = useRef(false);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.config.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.config.isLocked &&
          (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
        onPanResponderGrant: () => {
          const cur = latest.current;
          draggedRef.current = false;
          origin.current = {
            x: cur.config.x * cur.width,
            y: cur.config.y * cur.height,
          };
          cur.onSelect();
        },
        onPanResponderMove: (_, gesture) => {
          const cur = latest.current;
          if (
            !draggedRef.current &&
            (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2)
          ) {
            draggedRef.current = true;
            cur.onDragStart();
          }
          const px = clamp(
            origin.current.x + gesture.dx,
            0,
            Math.max(0, cur.width - cur.config.size),
          );
          const py = clamp(
            origin.current.y + gesture.dy,
            0,
            Math.max(0, cur.height - cur.config.size),
          );
          cur.onMove(px / cur.width, py / cur.height);
        },
      }),
    [],
  );

  if (config.isHidden || !config.enabled || !config.uri) return null;

  const left = clamp(config.x * width, 0, Math.max(0, width - config.size));
  const top = clamp(config.y * height, 0, Math.max(0, height - config.size));

  return (
    <View
      {...pan.panHandlers}
      style={{
        position: 'absolute',
        left,
        top,
        width: config.size,
        height: config.size,
        opacity: config.opacity ?? 1,
        borderWidth: isSelected ? 1.5 : 0,
        borderColor: PURPLE_COLOR,
        borderStyle: 'dashed',
        borderRadius: 8,
        transform: [{ rotate: `${config.rotation ?? 0}deg` }],
      }}
    >
      <Image
        source={{ uri: config.uri }}
        style={{ width: '100%', height: '100%' }}
        resizeMode="contain"
      />
      {isSelected && !config.isLocked && (
        <TouchableOpacity
          onPress={onDelete}
          style={{
            position: 'absolute',
            top: -8,
            right: -8,
            backgroundColor: '#EF4444',
            borderRadius: 10,
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          hitSlop={8}
        >
          <Icon name="close" size={12} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function makeStyles(c: ThemeColors, top: number, bottom: number) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.screen },
    topbar: {
      paddingTop: top + 6,
      paddingHorizontal: 10,
      paddingBottom: 8,
      backgroundColor: c.screen,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    spacer: { flex: 1 },
    topIcon: {
      minWidth: 36,
      height: 36,
      paddingHorizontal: 6,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    headerActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 9,
      height: 36,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    headerActionText: { fontSize: 11, fontWeight: '700', color: c.text },
    topButton: {
      minHeight: 36,
      paddingHorizontal: 11,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    draftButton: { backgroundColor: PURPLE_COLOR },
    downloadButton: { backgroundColor: '#059669' },
    topButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },

    quickBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: c.iconBg,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      gap: 8,
    },
    quickBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    miniBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 9,
      height: 28,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
    },
    miniBtnActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    miniBtnDisabled: { opacity: 0.4 },
    miniBtnText: { fontSize: 10, fontWeight: '700', color: c.text },
    miniBtnTextActive: { color: '#FFFFFF' },

    pinnedCanvasArea: {
      backgroundColor: c.iconBg,
      paddingVertical: 10,
      paddingHorizontal: 12,
      alignItems: 'center',
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    poster: {
      overflow: 'hidden',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.16,
      shadowRadius: 8,
      elevation: 5,
    },

    keyboardArea: { flex: 1, minHeight: 0 },
    controlsScroll: { flex: 1 },
    controlsContent: { padding: 12, paddingBottom: 24, gap: 12 },

    controlPanel: {
      backgroundColor: c.iconBg,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 13,
      paddingBottom: 24,
      gap: 11,
    },
    controlHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    panelTitle: { color: c.text, fontSize: 14, fontWeight: '900', flex: 1 },
    sectionLabel: {
      color: c.subText,
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    smallText: { color: c.subText, fontSize: 11, lineHeight: 17 },
    chipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    chip: {
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
      borderRadius: 10,
      paddingHorizontal: 10,
      minHeight: 34,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    chipActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    chipText: { color: c.text, fontSize: 11, fontWeight: '700' },
    chipTextActive: { color: '#FFFFFF' },

    frameInlineInput: {
      backgroundColor: c.iconBg,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 14,
      fontWeight: '600',
      color: c.text,
    },

    formatRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    formatIconBtn: {
      minWidth: 38,
      height: 34,
      paddingHorizontal: 10,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
      alignItems: 'center',
      justifyContent: 'center',
    },
    formatIconBtnActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    formatIconLabel: { fontSize: 14, fontWeight: '800', color: c.text },
    formatIconLabelActive: { color: '#FFFFFF' },
    stepperBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.screen,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 10,
      overflow: 'hidden',
    },
    stepperBtn: { paddingHorizontal: 10, height: 32, alignItems: 'center', justifyContent: 'center' },
    stepperValue: {
      paddingHorizontal: 7,
      fontSize: 11,
      fontWeight: '800',
      color: c.text,
      minWidth: 40,
      textAlign: 'center',
    },
    colorPaletteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    colorSwatch: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorSwatchSelected: {
      borderWidth: 2.5,
      borderColor: PURPLE_COLOR,
      transform: [{ scale: 1.14 }],
    },
    bgSwatchChip: {
      paddingHorizontal: 10,
      height: 29,
      borderRadius: 15,
      borderWidth: 1.5,
      borderColor: c.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    bgSwatchDot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1, borderColor: c.border },
    fontPresetCard: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fontPresetCardActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },

    toolbar: {
      paddingTop: 8,
      paddingBottom: Math.max(bottom, 8),
      paddingHorizontal: 8,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.screen,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 8,
    },
    toolbarScroll: { gap: 6, alignItems: 'center', paddingHorizontal: 2 },
    tool: {
      width: 62,
      minHeight: 56,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      gap: 3,
      borderWidth: 1,
      borderColor: c.border,
    },
    toolActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    toolLabel: { color: c.text, fontSize: 10, fontWeight: '800', textAlign: 'center' },
    toolLabelActive: { color: '#FFFFFF' },

    frameToolbarContainer: {
      backgroundColor: c.iconBg,
      borderRadius: 16,
      padding: 12,
      paddingBottom: 24,
      gap: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    frameToolbarRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    frameActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      height: 31,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
    },
    frameActionBtnActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    frameActionText: { fontSize: 9, fontWeight: '700', color: c.text },
    frameActionTextActive: { color: '#FFFFFF' },
    addMoreFramesBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      height: 31,
      borderRadius: 8,
      backgroundColor: PURPLE_COLOR,
    },
    addMoreFramesText: { fontSize: 9, fontWeight: '700', color: '#FFFFFF' },
    frameThumbScroll: { gap: 10, paddingVertical: 2 },
    frameThumbWrap: { width: 68, alignItems: 'center', gap: 4 },
    frameThumbItem: {
      width: 68,
      height: 68,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.border,
      position: 'relative',
      backgroundColor: '#FFFFFF',
    },
    frameThumbActive: { borderWidth: 2.5, borderColor: PURPLE_COLOR },
    frameThumbName: { fontSize: 9, fontWeight: '700', color: c.text, textAlign: 'center', width: '100%' },
    frameThumbPlaceholder: {
      flex: 1,
      backgroundColor: c.screen,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
    },
    frameEditorBox: {
      backgroundColor: c.screen,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      padding: 10,
      gap: 10,
    },

    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.28)', justifyContent: 'flex-end' },
    sheetBox: {
      backgroundColor: '#FFFFFF',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: Math.max(bottom + 14, 22),
      maxHeight: '82%',
      borderTopWidth: 1,
      borderColor: '#E5E7EB',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 12,
    },
    sheetHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#D1D5DB',
      alignSelf: 'center',
      marginBottom: 10,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: '#EDE9FE',
      marginBottom: 12,
    },
    sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sheetTitle: { fontSize: 16, fontWeight: '900', color: '#1F1B2E' },
    sheetCloseBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#F5F3FF',
      alignItems: 'center',
      justifyContent: 'center',
    },

    layerCountBadge: {
      backgroundColor: '#F5F3FF',
      borderWidth: 1,
      borderColor: '#DDD6FE',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
    },
    layerCountText: { fontSize: 11, fontWeight: '800', color: PURPLE_COLOR },
    layerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F8FAFC',
      borderWidth: 1,
      borderColor: '#E2E8F0',
      borderRadius: 14,
      paddingHorizontal: 10,
      paddingVertical: 10,
      gap: 10,
    },
    layerCardSelected: {
      backgroundColor: '#F5F3FF',
      borderColor: PURPLE_COLOR,
      borderWidth: 1.5,
    },
    layerIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#E2E8F0',
      alignItems: 'center',
      justifyContent: 'center',
    },
    layerIconWrapSelected: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    layerInfo: { flex: 1, gap: 2 },
    layerItemTitle: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
    layerItemSub: { fontSize: 10, fontWeight: '600', color: '#6B7280', textTransform: 'capitalize' },
    layerActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    layerActionIconBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#E2E8F0',
      alignItems: 'center',
      justifyContent: 'center',
    },

    wmToggleCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#F8FAFC',
      borderWidth: 1,
      borderColor: '#E2E8F0',
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    wmToggleLabel: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
    wmLightLabel: {
      fontSize: 11,
      fontWeight: '800',
      color: '#6B7280',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    wmLightChip: {
      borderWidth: 1,
      borderColor: '#E2E8F0',
      backgroundColor: '#F8FAFC',
      borderRadius: 10,
      paddingHorizontal: 12,
      minHeight: 35,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    wmLightChipActive: { backgroundColor: PURPLE_COLOR, borderColor: PURPLE_COLOR },
    wmLightChipText: { fontSize: 12, fontWeight: '700', color: '#1F2937' },
    wmLightChipTextActive: { color: '#FFFFFF' },
    wmTextInput: {
      backgroundColor: '#F8FAFC',
      borderWidth: 1,
      borderColor: '#DDD6FE',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      fontWeight: '600',
      color: '#1F2937',
    },
    wmDoneBtn: {
      marginTop: 12,
      backgroundColor: PURPLE_COLOR,
      borderRadius: 14,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wmDoneBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

    modalOverlay: { flex: 1, backgroundColor: '#000000', justifyContent: 'space-between' },
    cropHeader: {
      paddingTop: top + 10,
      paddingHorizontal: 16,
      paddingBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#111827',
    },
    cropHeaderTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
    cropContainer: {
      width: '100%',
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      overflow: 'hidden',
    },
    cropImage: { width: '100%', height: '100%' },
    cropDimMask: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.65)', zIndex: 5 },
    cropOverlay: {
      position: 'absolute',
      borderWidth: 1.5,
      borderColor: '#FFFFFF',
      backgroundColor: 'transparent',
      zIndex: 10,
    },
    cropGridH1: { position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.42)' },
    cropGridH2: { position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.42)' },
    cropGridV1: { position: 'absolute', left: '33.33%', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.42)' },
    cropGridV2: { position: 'absolute', left: '66.66%', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.42)' },
    cropCornerTouch: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 25 },
    cropEdgeTouch: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
    cropEdgePillH: { width: 34, height: 4, borderRadius: 2, backgroundColor: '#FFFFFF' },
    cropEdgePillV: { width: 4, height: 34, borderRadius: 2, backgroundColor: '#FFFFFF' },
    cropBracketTL: { width: 20, height: 20, borderTopWidth: 4, borderLeftWidth: 4, borderColor: '#FFFFFF' },
    cropBracketTR: { width: 20, height: 20, borderTopWidth: 4, borderRightWidth: 4, borderColor: '#FFFFFF' },
    cropBracketBL: { width: 20, height: 20, borderBottomWidth: 4, borderLeftWidth: 4, borderColor: '#FFFFFF' },
    cropBracketBR: { width: 20, height: 20, borderBottomWidth: 4, borderRightWidth: 4, borderColor: '#FFFFFF' },
    cropBottomBar: {
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: Math.max(bottom + 12, 24),
      backgroundColor: '#111827',
      gap: 12,
    },
    cropPresetRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
    cropPresetChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: '#1F2937',
      borderWidth: 1,
      borderColor: '#374151',
    },
    cropPresetText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
    cropActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    cropBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 14,
      backgroundColor: PURPLE_COLOR,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cropBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  });
}

export default function CreateScreen({
  onBack,
  type = 'photo',
  template,
  initialDraft,
}: Props) {
  const navigation = useNavigation<any>();
  const { colors, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [userId, setUserId] = useState('');
  const [isScreenFocused, setIsScreenFocused] = useState(true);

  const [showFrames, setShowFrames] = useState(false);
  const [showBackgroundScreen, setShowBackgroundScreen] = useState(false);
  const [showStickerScreen, setShowStickerScreen] = useState(false);

  const [showCropModal, setShowCropModal] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(null);
  const [cropStageSize, setCropStageSize] = useState({ w: width, h: height * 0.65 });

  const styles = useMemo(
    () => makeStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  const shot = useRef<any>(null);
  const overlayShot = useRef<any>(null);
  const [isExportingMedia, setIsExportingMedia] = useState(false);
  const mounted = useRef(false);

  const restored = initialDraft?.state;

  const [draftId, setDraftId] = useState(() => initialDraft?.id ?? makeId());

  const [currentTemplate, setCurrentTemplate] = useState<Template | undefined>(() =>
    restored ? ((restored.template ?? undefined) as Template | undefined) : template,
  );

  const initialSvgId =
    restored?.svgTemplateId ?? (template as any)?.svgTemplateId ?? null;
  const initialSvgDef = getSvgTemplateById(initialSvgId);

  const [svgTemplateId, setSvgTemplateId] = useState<string | null>(initialSvgId);
  const [svgPrimaryColor, setSvgPrimaryColor] = useState<string | null>(
    restored?.svgPrimaryColor ?? initialSvgDef?.primaryColor ?? null,
  );
  const [svgAccentColor, setSvgAccentColor] = useState<string | null>(
    restored?.svgAccentColor ?? initialSvgDef?.accentColor ?? null,
  );
  const [templateFilterCat, setTemplateFilterCat] = useState<'all' | SvgCategoryKey>(() => {
    if (type === 'logo') return 'logo';
    if (type === 'card') return 'business_card';
    return 'all';
  });

  const activeSvgTemplate = useMemo(
    () => getSvgTemplateById(svgTemplateId),
    [svgTemplateId],
  );

  // Frame & Layout Overrides State
  const [frame, setFrame] = useState<BusinessFrame | null>(
    () =>
      restored?.frameData ??
      BUSINESS_FRAMES.find(f => f.id === restored?.frameId) ??
      null,
  );
  const [frameLayoutOverrides, setFrameLayoutOverrides] = useState<FrameLayoutOverrides>(
    () => restored?.frameLayoutOverrides ?? {},
  );
  const [selectedFrameField, setSelectedFrameField] = useState<FrameFieldKey | null>('logo');

  const [savedFrames, setSavedFrames] = useState<BusinessFrame[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [frameRefreshKey, setFrameRefreshKey] = useState(0);

  const [frameFooterMeta, setFrameFooterMeta] = useState<FooterMeta>({
    phone: '',
    email: '',
    address: '',
    brandTitle: '',
  });
  const [hasCustomFooterMeta, setHasCustomFooterMeta] = useState(false);

  const [watermarkOn] = useState<boolean>(restored?.watermarkOn ?? false);
  const [customLogoUri, setCustomLogoUri] = useState<string | null>(
    restored?.watermarkUri ?? null,
  );

  const [showLayerModal, setShowLayerModal] = useState(false);
  const [showWatermarkModal, setShowWatermarkModal] = useState(false);
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [isSubscribedUser, setIsSubscribedUser] = useState(false);

  const [watermarkConfig, setWatermarkConfig] = useState<WatermarkConfig>(() => ({
    enabled: restored?.watermarkConfig?.enabled ?? restored?.watermarkOn ?? false,
    type: restored?.watermarkConfig?.type ?? (restored?.watermarkUri ? 'image' : 'text'),
    text: restored?.watermarkConfig?.text ?? '',
    fontSize: restored?.watermarkConfig?.fontSize ?? 18,
    color: restored?.watermarkConfig?.color ?? '#6B7280',
    opacity: restored?.watermarkConfig?.opacity ?? 0.28,
    position: (restored?.watermarkConfig?.position as WatermarkPosition) ?? 'center',
    rotation: restored?.watermarkConfig?.rotation ?? -38,
    isTiled: restored?.watermarkConfig?.isTiled ?? true,
    imageUri: restored?.watermarkConfig?.imageUri ?? restored?.watermarkUri ?? null,
  }));

  const [audioTrack, setAudioTrack] = useState<AudioTrack | null>(
    restored?.audioTrack ?? null,
  );
  const [stickers, setStickers] = useState<CanvasSticker[]>(
    () => restored?.stickers ?? [],
  );
  const [activeStickerId, setActiveStickerId] = useState<string | null>(null);

  const [logoConfig, setLogoConfig] = useState<CanvasLogoConfig>(() => ({
    enabled: !!(restored?.logoConfig?.enabled ?? restored?.watermarkUri),
    uri: restored?.logoConfig?.uri ?? restored?.watermarkUri ?? null,
    x: restored?.logoConfig?.x ?? 0.05,
    y: restored?.logoConfig?.y ?? 0.05,
    size: restored?.logoConfig?.size ?? 64,
    opacity: restored?.logoConfig?.opacity ?? 1,
    rotation: restored?.logoConfig?.rotation ?? 0,
    isLocked: restored?.logoConfig?.isLocked ?? false,
    isHidden: restored?.logoConfig?.isHidden ?? false,
  }));
  const [isLogoSelected, setIsLogoSelected] = useState(false);

  const manualAspectRef = useRef<boolean>(Boolean(restored?.canvasAspect));
  const [canvasAspect, setCanvasAspect] = useState<number>(
    restored?.canvasAspect ?? initialSvgDef?.aspectRatio ?? DEFAULT_CANVAS_ASPECT,
  );
  const [photoFilter, setPhotoFilter] = useState<PhotoFilterId>(
    restored?.photoFilter ?? 'none',
  );
  const [photoOpacity, setPhotoOpacity] = useState<number>(
    restored?.photoOpacity ?? 1,
  );
  const [photoFit, setPhotoFit] = useState<'cover' | 'contain'>('cover');
  const [templateScale, setTemplateScale] = useState<number>(
    typeof (restored as any)?.templateScale === 'number'
      ? (restored as any).templateScale
      : 1,
  );
  const [templateOffset, setTemplateOffset] = useState<{ x: number; y: number }>(
    (restored as any)?.templateOffset ?? { x: 0, y: 0 },
  );
  const templateGestureRef = useRef({
    startScale: 1,
    startDist: 0,
    startX: 0,
    startY: 0,
  });
  const templatePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt => evt.nativeEvent.touches.length >= 2,
        onMoveShouldSetPanResponder: (evt, gs) =>
          evt.nativeEvent.touches.length >= 2 ||
          Math.abs(gs.dx) > 6 ||
          Math.abs(gs.dy) > 6,
        onPanResponderGrant: evt => {
          const touches = evt.nativeEvent.touches;
          templateGestureRef.current.startScale = templateScale;
          templateGestureRef.current.startX = templateOffset.x;
          templateGestureRef.current.startY = templateOffset.y;
          if (touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            templateGestureRef.current.startDist = Math.hypot(dx, dy) || 1;
          } else {
            templateGestureRef.current.startDist = 0;
          }
        },
        onPanResponderMove: (evt, gs) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            const dist = Math.hypot(dx, dy);
            if (!templateGestureRef.current.startDist) {
              templateGestureRef.current.startDist = dist || 1;
              templateGestureRef.current.startScale = templateScale;
            }
            const nextScale = Math.max(
              0.4,
              Math.min(
                3,
                templateGestureRef.current.startScale *
                (dist / templateGestureRef.current.startDist),
              ),
            );
            setTemplateScale(nextScale);
          } else if (touches.length === 1) {
            setTemplateOffset({
              x: templateGestureRef.current.startX + gs.dx,
              y: templateGestureRef.current.startY + gs.dy,
            });
          }
        },
      }),
    [templateScale, templateOffset.x, templateOffset.y],
  );

  const [framesList, setFramesList] = useState<PostFrameInstance[]>([
    {
      id: makeId(),
      name: 'Frame 1',
      texts: (restored?.texts ?? templateTexts()).filter(t => !t.id.startsWith('frame-')),
      posterImage: restored?.posterImage ?? null,
      background: restored?.background ?? DEFAULT_BACKGROUND,
      backgroundId: restored?.backgroundId ?? null,
      frameId: restored?.frameId ?? null,
      frameData: restored?.frameData ?? null,
      frameLayoutOverrides: restored?.frameLayoutOverrides ?? {},
      stickers: restored?.stickers ?? [],
      logoConfig: restored?.logoConfig,
    },
  ]);
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const [allDrafts, setAllDrafts] = useState<Draft[]>([]);

  const initialTool: ToolKey =
    type === 'video'
      ? 'Audio'
      : type === 'i2v'
        ? 'Image'
        : type === 'logo' || type === 'card'
          ? 'Templates'
          : 'Frame';

  const [activeTool, setActiveTool] = useState<ToolKey>(initialTool);

  const [texts, setTexts] = useState<CanvasText[]>(() =>
    (restored?.texts ?? templateTexts()).filter(t => !t.id.startsWith('frame-')),
  );

  const [activeTextId, setActiveTextId] = useState<string | null>(null);
  const [focusTextId, setFocusTextId] = useState<string | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const [posterImage, setPosterImage] = useState<string | null>(
    restored?.posterImage ?? null,
  );

  const [background, setBackground] = useState(
    restored?.background ?? initialSvgDef?.canvasBg ?? DEFAULT_BACKGROUND,
  );

  const [backgroundId, setBackgroundId] = useState<string | null>(
    restored?.backgroundId ?? null,
  );
  const [backgroundCustomSource, setBackgroundCustomSource] = useState<any>(null);
  const backgroundImage =
    backgroundCustomSource ?? getBackgroundById(backgroundId)?.source ?? null;

  const glassOn = backgroundImage != null;
  const [, setDraftSaved] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  type HistorySnapshot = {
    texts: CanvasText[];
    stickers: CanvasSticker[];
    background: string;
    backgroundId: string | null;
    frame: BusinessFrame | null;
    frameLayoutOverrides: FrameLayoutOverrides;
    posterImage: string | null;
    photoFilter: PhotoFilterId;
    logoConfig: CanvasLogoConfig;
    svgTemplateId: string | null;
    svgPrimaryColor: string | null;
    svgAccentColor: string | null;
  };
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);
  const lastHistoryMetaRef = useRef<{ key: string; time: number }>({ key: '', time: 0 });

  const liveSnapshotRef = useRef<HistorySnapshot>({
    texts,
    stickers,
    background,
    backgroundId,
    frame,
    frameLayoutOverrides,
    posterImage,
    photoFilter,
    logoConfig,
    svgTemplateId,
    svgPrimaryColor,
    svgAccentColor,
  });

  liveSnapshotRef.current = {
    texts,
    stickers,
    background,
    backgroundId,
    frame,
    frameLayoutOverrides,
    posterImage,
    photoFilter,
    logoConfig,
    svgTemplateId,
    svgPrimaryColor,
    svgAccentColor,
  };

  const cloneSnapshot = (snap: HistorySnapshot): HistorySnapshot => ({
    texts: JSON.parse(JSON.stringify(snap.texts)),
    stickers: JSON.parse(JSON.stringify(snap.stickers)),
    background: snap.background,
    backgroundId: snap.backgroundId,
    frame: snap.frame ? JSON.parse(JSON.stringify(snap.frame)) : null,
    frameLayoutOverrides: JSON.parse(JSON.stringify(snap.frameLayoutOverrides || {})),
    posterImage: snap.posterImage,
    photoFilter: snap.photoFilter,
    logoConfig: JSON.parse(JSON.stringify(snap.logoConfig)),
    svgTemplateId: snap.svgTemplateId,
    svgPrimaryColor: snap.svgPrimaryColor,
    svgAccentColor: snap.svgAccentColor,
  });

  const pushHistory = useCallback((mergeKey?: string) => {
    const now = Date.now();
    if (
      mergeKey &&
      lastHistoryMetaRef.current.key === mergeKey &&
      now - lastHistoryMetaRef.current.time < 1200
    ) {
      lastHistoryMetaRef.current.time = now;
      return;
    }
    lastHistoryMetaRef.current = { key: mergeKey ?? '', time: now };
    const snap = cloneSnapshot(liveSnapshotRef.current);
    setUndoStack(prev => [...prev.slice(-19), snap]);
    setRedoStack([]);
  }, []);

  const applySnapshot = (snap: HistorySnapshot) => {
    setTexts(snap.texts);
    setStickers(snap.stickers);
    setBackground(snap.background);
    setBackgroundId(snap.backgroundId);
    setFrame(snap.frame);
    setFrameLayoutOverrides(snap.frameLayoutOverrides || {});
    setPosterImage(snap.posterImage);
    setPhotoFilter(snap.photoFilter);
    setLogoConfig(snap.logoConfig);
    setSvgTemplateId(snap.svgTemplateId);
    setSvgPrimaryColor(snap.svgPrimaryColor);
    setSvgAccentColor(snap.svgAccentColor);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const current = cloneSnapshot(liveSnapshotRef.current);
    setRedoStack(prev => [...prev, current]);
    setUndoStack(prev => prev.slice(0, -1));
    applySnapshot(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const current = cloneSnapshot(liveSnapshotRef.current);
    setUndoStack(prev => [...prev, current]);
    setRedoStack(prev => prev.slice(0, -1));
    applySnapshot(next);
  };

  const userTexts = useMemo(
    () => texts.filter(t => !t.id.startsWith('frame-')),
    [texts],
  );
  const activeUserText = userTexts.find(item => item.id === activeTextId) ?? null;
  const activeSticker = stickers.find(item => item.id === activeStickerId) ?? null;

  const [cropRect, setCropRect] = useState({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
  const isDarkCanvas = background === DARK_BACKGROUND;

  const businessLogo = business?.logo ? toImageSource(business.logo) : null;
  const logoUri = customLogoUri ? toImageSource(customLogoUri) : businessLogo;

  // Resolved Frame Meta
  const resolvedFrameTitle =
    (hasCustomFooterMeta && frameFooterMeta.brandTitle.trim()) ||
    business?.businessName?.trim() ||
    'Digital Content';
  const resolvedFramePhone =
    (hasCustomFooterMeta && frameFooterMeta.phone.trim()) ||
    business?.mobile?.trim() ||
    '+123456789';
  const resolvedFrameEmail =
    (hasCustomFooterMeta && frameFooterMeta.email.trim()) ||
    business?.email?.trim() ||
    'info@innovateiqtechno.com';
  const resolvedFrameAddress =
    (hasCustomFooterMeta && frameFooterMeta.address.trim()) ||
    getBusinessAddressText(business) ||
    'KBC Valsad';

  const mergedFrameSlots = useMemo<Record<FrameFieldKey, FrameFieldSlot> | null>(() => {
    if (!frame) return null;
    const base = getDefaultFrameSlots(frame);
    return {
      logo: { ...base.logo, ...frameLayoutOverrides.logo },
      brandTitle: { ...base.brandTitle, ...frameLayoutOverrides.brandTitle },
      phone: { ...base.phone, ...frameLayoutOverrides.phone },
      email: { ...base.email, ...frameLayoutOverrides.email },
      address: { ...base.address, ...frameLayoutOverrides.address },
    };
  }, [frame, frameLayoutOverrides]);

  const updateFrameSlot = useCallback(
    (field: FrameFieldKey, patch: Partial<FrameFieldSlot>, recordHistory = true) => {
      if (recordHistory) pushHistory(`frame-${field}`);
      setFrameLayoutOverrides(prev => ({
        ...prev,
        [field]: { ...(prev[field] ?? {}), ...patch },
      }));
    },
    [pushHistory],
  );

  const moveFrameFieldPreset = (
    field: FrameFieldKey,
    preset:
      | 'top-left'
      | 'top-center'
      | 'top-right'
      | 'bottom-left'
      | 'bottom-center'
      | 'bottom-right',
  ) => {
    if (!mergedFrameSlots) return;
    const cur = mergedFrameSlots[field];
    const w = cur.w;
    let x = cur.x;
    let y = cur.y;
    let align = cur.align;

    if (preset.includes('top')) {
      y = field === 'logo' ? 2 : 5;
    } else {
      y = field === 'logo' ? 79 : 91;
    }

    if (preset.includes('left')) {
      x = 3;
      if (field !== 'logo') align = 'start';
    } else if (preset.includes('center')) {
      x = Math.round((100 - w) / 2);
      if (field !== 'logo') align = 'middle';
    } else {
      x = Math.max(2, 97 - w);
      if (field !== 'logo') align = 'end';
    }

    updateFrameSlot(field, { x, y, align, hidden: false });
  };

  const swapFrameFieldPlaces = (a: FrameFieldKey, b: FrameFieldKey) => {
    if (!mergedFrameSlots || a === b) return;
    pushHistory();
    const slotA = mergedFrameSlots[a];
    const slotB = mergedFrameSlots[b];

    setFrameLayoutOverrides(prev => ({
      ...prev,
      [a]: {
        ...(prev[a] ?? {}),
        x: slotB.x,
        y: slotB.y,
        w: slotB.w,
        h: slotB.h,
        align: a === 'logo' ? slotA.align : slotB.align,
        color: a === 'logo' ? slotA.color : slotB.color,
        fontSize: a === 'logo' ? slotA.fontSize : slotB.fontSize,
        hidden: false,
      },
      [b]: {
        ...(prev[b] ?? {}),
        x: slotA.x,
        y: slotA.y,
        w: slotA.w,
        h: slotA.h,
        align: b === 'logo' ? slotB.align : slotA.align,
        color: b === 'logo' ? slotB.color : slotA.color,
        fontSize: b === 'logo' ? slotB.fontSize : slotA.fontSize,
        hidden: false,
      },
    }));
  };

  const loadFrameFooterMeta = useCallback(async () => {
    try {
      const storedMeta = await AsyncStorage.getItem(
        `${SAVED_FOOTER_META_KEY}_${currentUserId || 'guest'}`,
      );
      if (storedMeta) {
        const parsed = JSON.parse(storedMeta) as Partial<FooterMeta>;
        setFrameFooterMeta({
          phone: typeof parsed.phone === 'string' ? parsed.phone : '',
          email: typeof parsed.email === 'string' ? parsed.email : '',
          address: typeof parsed.address === 'string' ? parsed.address : '',
          brandTitle: typeof parsed.brandTitle === 'string' ? parsed.brandTitle : '',
        });
        setHasCustomFooterMeta(true);
      }
    } catch { }
  }, []);

  const updateFrameFieldValue = (field: EditableFrameField, nextVal: string) => {
    const nextMeta: FooterMeta = {
      brandTitle: field === 'brandTitle' ? nextVal : resolvedFrameTitle,
      phone: field === 'phone' ? nextVal : resolvedFramePhone,
      email: field === 'email' ? nextVal : resolvedFrameEmail,
      address: field === 'address' ? nextVal : resolvedFrameAddress,
    };
    setHasCustomFooterMeta(true);
    setFrameFooterMeta(nextMeta);
    AsyncStorage.setItem(
      `${SAVED_FOOTER_META_KEY}_${currentUserId || 'guest'}`,
      JSON.stringify(nextMeta),
    ).catch(() => { });
  };

  useEffect(() => {
    if (businessLogo && !logoConfig.uri) {
      setLogoConfig(prev => ({ ...prev, uri: businessLogo }));
    }
  }, [businessLogo, logoConfig.uri]);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const templateImage = (currentTemplate as any)?.background;

  const getTemplateUri = (): string | null => {
    if (!templateImage) return null;
    if (typeof templateImage === 'string') return templateImage;
    if (typeof templateImage === 'number') return null;
    if (typeof templateImage === 'object' && templateImage.uri) return templateImage.uri;
    return null;
  };

  const templateUri = getTemplateUri();
  const cropTargetImage = posterImage || templateUri;

  useEffect(() => {
    if (!cropTargetImage || typeof cropTargetImage !== 'string') {
      setImageSize(null);
      return;
    }
    Image.getSize(
      cropTargetImage,
      (w, h) => {
        setImageSize({ w, h });
        if (!posterImage && !manualAspectRef.current && w > 0 && h > 0) {
          setCanvasAspect(clamp(w / h, 0.5625, 1.777));
        }
      },
      () => setImageSize(null),
    );
  }, [cropTargetImage, posterImage]);

  useEffect(() => {
    if (logoUri && /^https?:/.test(logoUri)) {
      Image.prefetch(logoUri).catch(() => { });
    }
  }, [logoUri]);

  useEffect(() => {
    let active = true;
    getUser()
      .then(async data => {
        const u = data?.user ?? data?.data ?? data;
        const id = String(u?._id ?? u?.id ?? u?.userId ?? '');
        if (active && id) setUserId(id);
        if (id) await setCurrentUserId(id);
      })
      .catch(err => console.warn('user load failed', err));
    return () => {
      active = false;
    };
  }, []);

  const containRect = useMemo(() => {
    const stageW = cropStageSize.w;
    const stageH = cropStageSize.h;
    if (!imageSize || stageW <= 0 || stageH <= 0) {
      return { left: 0, top: 0, width: stageW, height: stageH };
    }
    const scale = Math.min(stageW / imageSize.w, stageH / imageSize.h);
    const dispW = imageSize.w * scale;
    const dispH = imageSize.h * scale;
    return {
      left: (stageW - dispW) / 2,
      top: (stageH - dispH) / 2,
      width: dispW,
      height: dispH,
    };
  }, [imageSize, cropStageSize]);

  const openCropModal = () => {
    if (!cropTargetImage) {
      Alert.alert('No image', 'Pehla image / template select karo.');
      return;
    }
    setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
    setShowCropModal(true);
  };

  const applyCropAspectPreset = (ratio: number | null) => {
    if (!ratio || !imageSize) {
      setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
      return;
    }
    const imgAspect = imageSize.w / imageSize.h;
    let cw = 0.85;
    let ch = 0.85;
    if (imgAspect > ratio) {
      cw = clamp((ratio / imgAspect) * 0.85, MIN_CROP_SIZE, 1);
      ch = 0.85;
    } else {
      cw = 0.85;
      ch = clamp((imgAspect / ratio) * 0.85, MIN_CROP_SIZE, 1);
    }
    setCropRect({ x: (1 - cw) / 2, y: (1 - ch) / 2, width: cw, height: ch });
  };

  const loadSavedFrames = useCallback(async () => {
    try {
      const frames = await resolveSavedFrames();
      setSavedFrames(frames);
      setFrame(current => {
        if (!current) return current;
        return frames.find(f => f.id === current.id) ?? current;
      });
    } catch {
      setSavedFrames([]);
    }
  }, []);

  const loadBusiness = useCallback(async () => {
    const uid = userId || (await loadCurrentUserId());
    if (!uid) {
      setBusiness(null);
      return;
    }
    try {
      const [list, active] = await Promise.all([
        getBusinesses(uid),
        getActiveBusiness(uid),
      ]);
      const matched =
        (active ? list.find(item => item.id === active.id) : null) ??
        list[0] ??
        null;
      setBusiness(matched);
    } catch (error) {
      console.warn('business load failed', error);
      setBusiness(null);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      loadSavedFrames();
      loadFrameFooterMeta();
      loadBusiness();
      getSubscriptionStatus()
        .then(status => setIsSubscribedUser(Boolean(status?.isSubscribed)))
        .catch(() => { });
      return () => {
        setIsScreenFocused(false);
      };
    }, [loadSavedFrames, loadFrameFooterMeta, loadBusiness]),
  );

  const svgInitAppliedRef = useRef(false);
  useEffect(() => {
    if (!restored && initialSvgDef && !svgInitAppliedRef.current) {
      svgInitAppliedRef.current = true;
      setCanvasAspect(initialSvgDef.aspectRatio);
      manualAspectRef.current = true;
      setBackground(initialSvgDef.canvasBg);
      setTexts(buildEditableTextsForSvgTemplate(initialSvgDef, business));
      if (initialSvgDef.hasLogoSlot && initialSvgDef.logoSlot && businessLogo) {
        setLogoConfig(prev => ({
          ...prev,
          enabled: true,
          uri: businessLogo,
          x: initialSvgDef.logoSlot!.x,
          y: initialSvgDef.logoSlot!.y,
          size: initialSvgDef.logoSlot!.size,
        }));
      }
    }
  }, [restored, initialSvgDef, business, businessLogo]);

  const templateKey = template
    ? String((template as any).id ?? JSON.stringify(template))
    : '';

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }

    const nextSvgId = (template as any)?.svgTemplateId ?? null;
    const nextSvg = getSvgTemplateById(nextSvgId);

    setCurrentTemplate(template);
    setSvgTemplateId(nextSvgId);
    setSvgPrimaryColor(nextSvg?.primaryColor ?? null);
    setSvgAccentColor(nextSvg?.accentColor ?? null);

    if (nextSvg) {
      manualAspectRef.current = true;
      setCanvasAspect(nextSvg.aspectRatio);
      setBackground(nextSvg.canvasBg);
      setTexts(buildEditableTextsForSvgTemplate(nextSvg, business));
    } else {
      manualAspectRef.current = false;
      setTexts(templateTexts());
      setBackground(DEFAULT_BACKGROUND);
    }

    setActiveTextId(null);
    setFocusTextId(null);
    setPosterImage(null);
    setBackgroundId(null);
    setFrame(null);
    setFrameLayoutOverrides({});
    setDraftSaved(false);
    setDraftId(makeId());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateKey]);

  useEffect(() => {
    setDraftSaved(false);
  }, [
    texts,
    posterImage,
    background,
    backgroundId,
    frame,
    frameLayoutOverrides,
    currentTemplate,
    svgTemplateId,
    svgPrimaryColor,
    svgAccentColor,
    watermarkOn,
    watermarkConfig,
    customLogoUri,
    stickers,
    audioTrack,
    canvasAspect,
    photoFilter,
  ]);

  const placeholderColor = isDarkCanvas ? '#D1D5DB' : '#9AA4B2';

  const maxCanvasW = Math.min(width - 44, 420);
  const maxCanvasH = Math.min(height * 0.36, 320);
  let posterWidth = maxCanvasW;
  let posterHeight = posterWidth / canvasAspect;
  if (posterHeight > maxCanvasH) {
    posterHeight = maxCanvasH;
    posterWidth = posterHeight * canvasAspect;
  }

  const goBack = () => {
    if (onBack) onBack();
    else if (navigation.canGoBack()) navigation.goBack();
  };

  const selectFrame = (item: BusinessFrame | null) => {
    pushHistory();
    setFrame(item);
    setFrameLayoutOverrides({});
    setSelectedFrameField(item ? 'logo' : null);
    setTexts(prev => prev.filter(t => !t.id.startsWith('frame-')));
  };

  const applySvgTemplate = useCallback(
    (def: SvgTemplateDef) => {
      pushHistory();
      setSvgTemplateId(def.id);
      setSvgPrimaryColor(def.primaryColor);
      setSvgAccentColor(def.accentColor);
      setCurrentTemplate(undefined);
      setPosterImage(null);
      setBackgroundId(null);
      setBackgroundCustomSource(null);
      setBackground(def.canvasBg);
      manualAspectRef.current = true;
      setCanvasAspect(def.aspectRatio);
      setTexts(buildEditableTextsForSvgTemplate(def, business));
      if (def.hasLogoSlot && def.logoSlot && businessLogo) {
        setLogoConfig(prev => ({
          ...prev,
          enabled: true,
          uri: businessLogo,
          x: def.logoSlot!.x,
          y: def.logoSlot!.y,
          size: def.logoSlot!.size,
        }));
      } else {
        setLogoConfig(prev => ({ ...prev, enabled: false }));
      }
    },
    [business, businessLogo, pushHistory],
  );

  const addText = (initialValue = '', extraStyle?: Partial<CanvasText>) => {
    pushHistory();
    const id = makeId();
    const offset = (userTexts.length % 4) * 0.06;

    setTexts(items => [
      ...items,
      {
        id,
        value: initialValue,
        x: (1 - TEXT_BOX_WIDTH) / 2,
        y: clamp(0.38 + offset, 0.05, 0.82),
        fontSize: 22,
        color: isDarkCanvas ? '#FFFFFF' : '#1E293B',
        fontWeight: '700',
        fontStyle: 'normal',
        textDecorationLine: 'none',
        textTransform: 'none',
        letterSpacing: 0,
        textShadow: false,
        backgroundColor: 'transparent',
        opacity: 1,
        rotation: 0,
        align: 'center',
        ...extraStyle,
      },
    ]);

    setActiveTextId(id);
    setFocusTextId(initialValue ? null : id);
    setActiveStickerId(null);
    setIsLogoSelected(false);
    setActiveTool('Text');
  };

  const duplicateActiveText = () => {
    if (!activeUserText) return;
    pushHistory();
    const id = makeId();
    setTexts(items => [
      ...items,
      {
        ...activeUserText,
        id,
        x: clamp(activeUserText.x + 0.04, 0, 0.85),
        y: clamp(activeUserText.y + 0.06, 0, 0.85),
      },
    ]);
    setActiveTextId(id);
  };

  const updateText = (id: string, value: string) => {
    pushHistory('typing');
    setTexts(items =>
      items.map(item => (item.id === id ? { ...item, value } : item)),
    );
  };

  const updateActiveText = (changes: Partial<CanvasText>) => {
    if (!activeUserText) return;
    pushHistory();
    setTexts(items =>
      items.map(item =>
        item.id === activeUserText.id ? { ...item, ...changes } : item,
      ),
    );
  };

  const deleteTextById = (id: string) => {
    pushHistory();
    setTexts(items => items.filter(item => item.id !== id));
    if (activeTextId === id) {
      setActiveTextId(null);
      setFocusTextId(null);
    }
    Keyboard.dismiss();
  };

  const deleteActiveText = () => {
    if (!activeUserText) return;
    deleteTextById(activeUserText.id);
  };

  const moveText = (id: string, x: number, y: number) => {
    setTexts(items =>
      items.map(item => (item.id === id ? { ...item, x, y } : item)),
    );
  };

  const pickImage = async () => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
      if (result.didCancel || result.errorCode) return;
      const uri = result.assets?.[0]?.uri;
      if (uri) {
        pushHistory();
        setPosterImage(uri);
      }
    } catch { }
  };

  const captureFromCamera = async () => {
    const hasPerm = await requestCameraPermission();
    if (!hasPerm) return;
    try {
      const result = await launchCamera({ mediaType: 'photo', cameraType: 'back', saveToPhotos: false });
      if (result.didCancel || result.errorCode) return;
      const uri = result.assets?.[0]?.uri;
      if (uri) {
        pushHistory();
        setPosterImage(uri);
      }
    } catch { }
  };

  const pickLogo = async () => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
      if (result.didCancel || result.errorCode) return;
      const uri = result.assets?.[0]?.uri;
      if (uri) {
        pushHistory();
        setCustomLogoUri(uri);
        setLogoConfig(prev => ({ ...prev, enabled: true, uri }));
        setIsLogoSelected(true);
      }
    } catch { }
  };

  const pickWatermarkImage = async () => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
      if (result.didCancel || result.errorCode) return;
      const uri = result.assets?.[0]?.uri;
      if (uri) {
        setWatermarkConfig(prev => ({ ...prev, enabled: true, type: 'image', imageUri: uri }));
      }
    } catch { }
  };

  const applyCrop = async () => {
    if (!cropTargetImage || !imageSize) return;
    setIsCropping(true);
    try {
      const offsetX = clamp(Math.round(cropRect.x * imageSize.w), 0, Math.max(0, imageSize.w - 10));
      const offsetY = clamp(Math.round(cropRect.y * imageSize.h), 0, Math.max(0, imageSize.h - 10));
      const cropW = clamp(Math.round(cropRect.width * imageSize.w), 10, imageSize.w - offsetX);
      const cropH = clamp(Math.round(cropRect.height * imageSize.h), 10, imageSize.h - offsetY);

      const croppedImage = await ImageEditor.cropImage(cropTargetImage, {
        offset: { x: offsetX, y: offsetY },
        size: { width: cropW, height: cropH },
      });

      pushHistory();
      setPosterImage(croppedImage.uri);
      setCurrentTemplate(undefined);
      setShowCropModal(false);
    } catch (error: any) {
      console.warn(error);
      Alert.alert('Crop failed', 'Image crop nathi thai. Fari try karo.');
    } finally {
      setIsCropping(false);
    }
  };

  const capturePoster = async (): Promise<string | null> => {
    try {
      Keyboard.dismiss();
      setActiveTextId(null);
      setActiveStickerId(null);
      setIsLogoSelected(false);
      setSelectedFrameField(null);
      setFocusTextId(null);
      await new Promise<void>(resolve => setTimeout(resolve, 220));
      const uri = await shot.current?.capture?.();
      return uri ? toFileUri(uri) : null;
    } catch (error) {
      console.warn('capture failed', error);
      return null;
    }
  };

  const capturePosterBase64 = async (
    format: 'png' | 'jpg' = 'png',
    quality = 1,
  ): Promise<string | null> => {
    try {
      Keyboard.dismiss();
      setActiveTextId(null);
      setActiveStickerId(null);
      setIsLogoSelected(false);
      setSelectedFrameField(null);
      setFocusTextId(null);
      await new Promise<void>(resolve => setTimeout(resolve, 220));
      if (!shot.current) return null;
      const base64 = await captureRef(shot.current, {
        format,
        quality,
        result: 'base64',
      });
      return typeof base64 === 'string' && base64.length > 0 ? base64 : null;
    } catch (error) {
      console.warn('base64 capture failed', error);
      return null;
    }
  };

  const capturePortableDataUri = async (): Promise<string | null> => {
    const jpgBase64 = await capturePosterBase64('jpg', 0.72);
    if (!jpgBase64) return null;
    return `data:image/jpeg;base64,${jpgBase64}`;
  };

  const buildState = (): DraftState => ({
    texts: texts.filter(t => !t.id.startsWith('frame-')),
    posterImage,
    background,
    backgroundId,
    frameId: frame?.id ?? null,
    frameData: frame ?? null,
    frameLayoutOverrides,
    template: (currentTemplate as Record<string, any>) ?? null,
    svgTemplateId,
    svgPrimaryColor,
    svgAccentColor,
    watermarkOn: watermarkConfig.enabled,
    watermarkUri: watermarkConfig.imageUri ?? customLogoUri,
    watermarkConfig: { ...watermarkConfig },
    audioTrack,
    stickers,
    logoConfig: { ...logoConfig },
    framesList,
    currentFrameIndex: activeFrameIndex,
    canvasAspect,
    photoFilter,
    photoOpacity,
  });

  const loadAllDrafts = useCallback(async () => {
    try {
      const drafts = await getDrafts();
      setAllDrafts(drafts);
    } catch {
      setAllDrafts([]);
    }
  }, []);

  useEffect(() => {
    loadAllDrafts();
  }, [loadAllDrafts]);

  const syncPostToServer = async ({
    id,
    title,
    state,
    status,
    portableImageUrl,
  }: {
    id?: string;
    title: string;
    state: DraftState;
    status: 'draft' | 'published';
    portableImageUrl?: string | null;
  }): Promise<string | null> => {
    try {
      const token =
        (await tokenStorage.get()) ||
        (await AsyncStorage.getItem('auth_token'));
      if (!token) return null;

      const tplBg = (state.template as any)?.background;
      const tplUri =
        typeof tplBg === 'string'
          ? tplBg
          : tplBg && typeof tplBg === 'object' && typeof tplBg.uri === 'string'
            ? tplBg.uri
            : '';

      const fallbackImg =
        portableImageUrl ||
        (state.posterImage && /^https?:|^data:/.test(state.posterImage)
          ? state.posterImage
          : '') ||
        (tplUri && /^https?:|^data:/.test(tplUri) ? tplUri : '');

      const makePayload = (imgUrl: string) => ({
        title: title || 'Untitled post',
        type: state.audioTrack?.uri ? 'video' : 'photo',
        imageUrl: imgUrl,
        frameId: state.frameId || '',
        frames: state.framesList || [],
        texts: state.texts || [],
        background: state.background || '#FFFFFF',
        watermark: state.watermarkConfig || null,
        stickers: state.stickers || [],
        audioTrack: state.audioTrack || null,
        images: state.posterImage ? [{ uri: state.posterImage }] : [],
        layers: [state],
        status,
      });

      const sendRequest = async (payload: any) => {
        if (id && /^[a-f0-9]{24}$/i.test(id)) {
          try {
            await API.put(`/posts/${id}`, payload);
            return id;
          } catch { }
        }
        const res = await API.post('/posts', payload);
        const created = res.data?.post ?? res.data?.data ?? res.data;
        return created?._id || created?.id ? String(created._id || created.id) : null;
      };

      try {
        return await sendRequest(makePayload(fallbackImg));
      } catch {
        // Retry without large data URI if backend body-size limit rejects base64
        const compactUrl =
          tplUri && /^https?:/.test(tplUri) ? tplUri : '';
        return await sendRequest(makePayload(compactUrl));
      }
    } catch {
      return null;
    }
  };

  const saveDraft = async () => {
    const now = Date.now();
    const title = titleFromTexts(texts);
    const state = buildState();
    try {
      await saveDraftRecord({
        id: draftId,
        title,
        createdAt: initialDraft?.createdAt ?? now,
        updatedAt: now,
        state,
      });

      const portablePreview = await capturePortableDataUri();
      const remoteId = await syncPostToServer({
        id: draftId,
        title,
        state,
        status: 'draft',
        portableImageUrl: portablePreview,
      });
      if (remoteId && remoteId !== draftId) {
        await deleteDraft(draftId);
        await saveDraftRecord({
          id: remoteId,
          title,
          createdAt: initialDraft?.createdAt ?? now,
          updatedAt: now,
          state,
        });
        setDraftId(remoteId);
      }

      setDraftSaved(true);
      Alert.alert('Draft Saved', 'Your draft has been saved to your account.');
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Draft could not be saved.');
    }
  };

  const saveAsNewDraft = async () => {
    const newId = makeId();
    const now = Date.now();
    const title = titleFromTexts(texts);
    const state = buildState();
    try {
      await saveDraftRecord({ id: newId, title, createdAt: now, updatedAt: now, state });
      const portablePreview = await capturePortableDataUri();
      const remoteId = await syncPostToServer({
        id: newId,
        title,
        state,
        status: 'draft',
        portableImageUrl: portablePreview,
      });
      const finalId = remoteId || newId;
      if (remoteId && remoteId !== newId) {
        await deleteDraft(newId);
        await saveDraftRecord({ id: remoteId, title, createdAt: now, updatedAt: now, state });
      }
      setDraftId(finalId);
      setDraftSaved(true);
      Alert.alert('New Draft Saved', 'Your new draft has been saved to your account.');
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Draft could not be saved.');
    }
  };

  const loadDraftById = async (d: Draft) => {
    try {
      const s = d.state;
      setDraftId(d.id);
      setTexts((s.texts ?? []).filter(t => !t.id.startsWith('frame-')));
      setPosterImage(s.posterImage ?? null);
      setBackground(s.background ?? DEFAULT_BACKGROUND);
      setBackgroundId(s.backgroundId ?? null);
      setCurrentTemplate(s.template as any);
      setSvgTemplateId(s.svgTemplateId ?? null);
      setSvgPrimaryColor(s.svgPrimaryColor ?? null);
      setSvgAccentColor(s.svgAccentColor ?? null);
      const allKnownFrames = [...savedFrames, ...BUSINESS_FRAMES];
      setFrame(s.frameData ?? allKnownFrames.find(f => f.id === s.frameId) ?? null);
      setFrameLayoutOverrides(s.frameLayoutOverrides ?? {});
      if (s.canvasAspect) {
        manualAspectRef.current = true;
        setCanvasAspect(s.canvasAspect);
      }
      if (s.photoFilter) setPhotoFilter(s.photoFilter);
      if (typeof s.photoOpacity === 'number') setPhotoOpacity(s.photoOpacity);
      if (s.watermarkConfig) {
        setWatermarkConfig(s.watermarkConfig);
      } else {
        setWatermarkConfig(prev => ({
          ...prev,
          enabled: !!s.watermarkOn,
          imageUri: s.watermarkUri ?? null,
        }));
      }
      if (s.logoConfig) setLogoConfig(s.logoConfig);
      if (s.audioTrack) setAudioTrack(s.audioTrack);
      if (s.stickers) setStickers(s.stickers);
      if (s.framesList && s.framesList.length > 0) {
        setFramesList(s.framesList);
        setActiveFrameIndex(s.currentFrameIndex ?? 0);
      }
      setShowDraftsModal(false);
      Alert.alert('Draft Loaded', `"${d.title}" loaded successfully.`);
    } catch {
      Alert.alert('Error', 'Error loading draft.');
    }
  };

  const deleteDraftById = async (id: string) => {
    try {
      await deleteDraft(id);
      const token =
        (await tokenStorage.get()) ||
        (await AsyncStorage.getItem('auth_token'));
      if (token && /^[a-f0-9]{24}$/i.test(id)) {
        API.delete(`/posts/${id}`).catch(() => { });
      }
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Draft could not be deleted.');
    }
  };

  const canvasLayers: CanvasLayer[] = useMemo(() => {
    const layers: CanvasLayer[] = [];

    layers.push({
      id: 'layer-background',
      title: backgroundId ? 'Background Pattern' : 'Canvas Background',
      type: 'background',
      icon: 'image-outline',
      isHidden: false,
      isLocked: true,
      zIndex: 0,
    });

    if (posterImage || templateImage || activeSvgTemplate) {
      layers.push({
        id: 'layer-image',
        title: activeSvgTemplate
          ? activeSvgTemplate.title
          : posterImage
            ? 'User Image'
            : 'Template Image',
        type: 'image',
        icon: 'image',
        isHidden: false,
        isLocked: false,
        zIndex: 1,
      });
    }

    if (frame) {
      layers.push({
        id: 'layer-frame',
        title: frame.name || 'Frame Border',
        type: 'frame',
        icon: 'scan-outline',
        isHidden: false,
        isLocked: false,
        zIndex: 2,
      });
    }

    userTexts.forEach((t, i) => {
      layers.push({
        id: t.id,
        title: t.value?.trim()
          ? `Text: ${t.value.substring(0, 18)}${t.value.length > 18 ? '...' : ''}`
          : `Text Layer ${i + 1}`,
        type: 'text',
        icon: 'text-outline',
        isHidden: !!t.isHidden,
        isLocked: !!t.isLocked,
        zIndex: 10 + i,
      });
    });

    stickers.forEach((st, i) => {
      layers.push({
        id: st.id,
        title: `${st.emoji} Sticker ${i + 1}`,
        type: 'sticker',
        icon: 'happy-outline',
        isHidden: !!st.isHidden,
        isLocked: !!st.isLocked,
        zIndex: 30 + i,
      });
    });

    if (logoConfig.enabled && logoConfig.uri) {
      layers.push({
        id: 'layer-logo',
        title: 'Brand Logo',
        type: 'logo',
        icon: 'business-outline',
        isHidden: !!logoConfig.isHidden,
        isLocked: !!logoConfig.isLocked,
        zIndex: 50,
      });
    }

    if (watermarkConfig.enabled) {
      layers.push({
        id: 'layer-watermark',
        title: watermarkConfig.text
          ? `Watermark (${watermarkConfig.text})`
          : 'Watermark Logo',
        type: 'watermark',
        icon: 'color-fill-outline',
        isHidden: false,
        isLocked: false,
        zIndex: 60,
      });
    }

    return layers;
  }, [
    backgroundId,
    posterImage,
    templateImage,
    activeSvgTemplate,
    frame,
    userTexts,
    stickers,
    logoConfig,
    watermarkConfig,
  ]);

  const handleMoveLayer = (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
    const isText = texts.some(t => t.id === id);
    if (isText) {
      const idx = texts.findIndex(t => t.id === id);
      if (idx === -1) return;
      pushHistory();
      const copy = [...texts];
      const item = copy.splice(idx, 1)[0];
      if (direction === 'top') copy.push(item);
      else if (direction === 'bottom') copy.unshift(item);
      else if (direction === 'up' && idx < copy.length) copy.splice(idx + 1, 0, item);
      else if (direction === 'down' && idx > 0) copy.splice(idx - 1, 0, item);
      else copy.splice(idx, 0, item);
      setTexts(copy);
      return;
    }

    const isStk = stickers.some(s => s.id === id);
    if (isStk) {
      const idx = stickers.findIndex(s => s.id === id);
      if (idx === -1) return;
      pushHistory();
      const copy = [...stickers];
      const item = copy.splice(idx, 1)[0];
      if (direction === 'top') copy.push(item);
      else if (direction === 'bottom') copy.unshift(item);
      else if (direction === 'up' && idx < copy.length) copy.splice(idx + 1, 0, item);
      else if (direction === 'down' && idx > 0) copy.splice(idx - 1, 0, item);
      else copy.splice(idx, 0, item);
      setStickers(copy);
    }
  };

  const handleToggleLayerVisibility = (layerId: string) => {
    pushHistory();
    if (layerId === 'layer-logo') {
      setLogoConfig(l => ({ ...l, isHidden: !l.isHidden }));
      return;
    }
    if (layerId === 'layer-frame') {
      setFrame(f => (f ? null : BUSINESS_FRAMES[0] ?? null));
      return;
    }
    if (layerId === 'layer-watermark') {
      setWatermarkConfig(w => ({ ...w, enabled: !w.enabled }));
      return;
    }
    setTexts(items => items.map(t => (t.id === layerId ? { ...t, isHidden: !t.isHidden } : t)));
    setStickers(items => items.map(s => (s.id === layerId ? { ...s, isHidden: !s.isHidden } : s)));
  };

  const handleToggleLayerLock = (layerId: string) => {
    if (layerId === 'layer-logo') {
      setLogoConfig(l => ({ ...l, isLocked: !l.isLocked }));
      return;
    }
    setTexts(items => items.map(t => (t.id === layerId ? { ...t, isLocked: !t.isLocked } : t)));
    setStickers(items => items.map(s => (s.id === layerId ? { ...s, isLocked: !s.isLocked } : s)));
  };

  const handleDeleteLayer = (layerId: string) => {
    pushHistory();
    if (layerId === 'layer-image') {
      setPosterImage(null);
      setSvgTemplateId(null);
      return;
    }
    if (layerId === 'layer-frame') {
      setFrame(null);
      setFrameLayoutOverrides({});
      return;
    }
    if (layerId === 'layer-logo') {
      setLogoConfig(l => ({ ...l, enabled: false }));
      return;
    }
    if (layerId === 'layer-watermark') {
      setWatermarkConfig(w => ({ ...w, enabled: false }));
      return;
    }
    setTexts(items => items.filter(t => t.id !== layerId));
    setStickers(items => items.filter(s => s.id !== layerId));
  };

  const handleSelectLayer = (layerId: string) => {
    const isText = texts.some(t => t.id === layerId);
    if (isText) {
      setActiveTextId(layerId);
      setActiveStickerId(null);
      setIsLogoSelected(false);
      if (!layerId.startsWith('frame-')) setActiveTool('Text');
      setShowLayerModal(false);
      return;
    }
    const isStk = stickers.some(s => s.id === layerId);
    if (isStk) {
      setActiveStickerId(layerId);
      setActiveTextId(null);
      setIsLogoSelected(false);
      setActiveTool('Stickers');
      setShowLayerModal(false);
      return;
    }
    if (layerId === 'layer-frame') {
      setActiveTool('Frame');
      setShowLayerModal(false);
      return;
    }
    if (layerId === 'layer-logo') {
      setIsLogoSelected(true);
      setActiveTextId(null);
      setActiveStickerId(null);
      setShowLayerModal(false);
      return;
    }
    if (layerId === 'layer-watermark') {
      setShowLayerModal(false);
      setShowWatermarkModal(true);
    }
  };

  const syncCurrentFrameToInstance = () => {
    setFramesList(prev =>
      prev.map((inst, idx) =>
        idx === activeFrameIndex
          ? {
            ...inst,
            texts,
            posterImage,
            background,
            backgroundId,
            frameId: frame?.id ?? null,
            frameData: frame ?? null,
            frameLayoutOverrides,
            stickers,
            logoConfig: { ...logoConfig },
            watermarkConfig: { ...watermarkConfig },
          }
          : inst,
      ),
    );
  };

  const switchFrame = (targetIdx: number) => {
    if (targetIdx === activeFrameIndex || targetIdx < 0 || targetIdx >= framesList.length) return;
    syncCurrentFrameToInstance();
    const target = framesList[targetIdx];
    const allKnownFrames = [...savedFrames, ...BUSINESS_FRAMES];
    setActiveFrameIndex(targetIdx);
    setTexts((target.texts ?? []).filter(t => !t.id.startsWith('frame-')));
    setPosterImage(target.posterImage ?? null);
    setBackground(target.background ?? DEFAULT_BACKGROUND);
    setBackgroundId(target.backgroundId ?? null);
    setFrame(target.frameData ?? allKnownFrames.find(f => f.id === target.frameId) ?? null);
    setFrameLayoutOverrides(target.frameLayoutOverrides ?? {});
    setStickers(target.stickers ?? []);
    if (target.logoConfig) setLogoConfig(target.logoConfig);
  };

  const addNewFrameInstance = () => {
    syncCurrentFrameToInstance();
    const newIdx = framesList.length;
    const newFrameItem: PostFrameInstance = {
      id: makeId(),
      name: `Frame ${newIdx + 1}`,
      texts: templateTexts(),
      posterImage: null,
      background: DEFAULT_BACKGROUND,
      backgroundId: null,
      frameId: frame?.id ?? null,
      frameData: frame ?? null,
      frameLayoutOverrides,
      stickers: [],
      logoConfig,
    };
    setFramesList(prev => [...prev, newFrameItem]);
    setActiveFrameIndex(newIdx);
    setTexts(newFrameItem.texts);
    setPosterImage(null);
    setBackground(DEFAULT_BACKGROUND);
    setBackgroundId(null);
    setStickers([]);
  };

  const duplicateCurrentFrame = () => {
    syncCurrentFrameToInstance();
    const newIdx = framesList.length;
    const duplicated: PostFrameInstance = {
      id: makeId(),
      name: `Frame ${newIdx + 1}`,
      texts: JSON.parse(JSON.stringify(texts)),
      posterImage,
      background,
      backgroundId,
      frameId: frame?.id ?? null,
      frameData: frame ? JSON.parse(JSON.stringify(frame)) : null,
      frameLayoutOverrides: JSON.parse(JSON.stringify(frameLayoutOverrides || {})),
      stickers: JSON.parse(JSON.stringify(stickers)),
      logoConfig: logoConfig ? { ...logoConfig } : undefined,
    };
    setFramesList(prev => [...prev, duplicated]);
    setActiveFrameIndex(newIdx);
  };

  const removeCurrentFrame = () => {
    if (framesList.length <= 1) {
      Alert.alert('Cannot Remove', 'You must have at least one frame.');
      return;
    }
    const filtered = framesList.filter((_, idx) => idx !== activeFrameIndex);
    const newIdx = Math.max(0, activeFrameIndex - 1);
    const allKnownFrames = [...savedFrames, ...BUSINESS_FRAMES];
    setFramesList(filtered);
    setActiveFrameIndex(newIdx);
    const target = filtered[newIdx];
    setTexts((target.texts ?? []).filter(t => !t.id.startsWith('frame-')));
    setPosterImage(target.posterImage ?? null);
    setBackground(target.background ?? DEFAULT_BACKGROUND);
    setBackgroundId(target.backgroundId ?? null);
    setFrame(target.frameData ?? allKnownFrames.find(f => f.id === target.frameId) ?? null);
    setFrameLayoutOverrides(target.frameLayoutOverrides ?? {});
    setStickers(target.stickers ?? []);
  };

  const hasAudioTrack = Boolean(audioTrack?.uri);

  const isVideoCanvas = Boolean(
    currentTemplate?.mediaType === 'video' &&
    currentTemplate?.mediaUrl &&
    !posterImage,
  );

  const isVideoOutput = isVideoCanvas || hasAudioTrack;

  const exportCompositedVideoToCache = async (): Promise<string | null> => {
    if (isVideoCanvas && currentTemplate?.mediaUrl) {
      Keyboard.dismiss();
      setActiveTextId(null);
      setActiveStickerId(null);
      setSelectedFrameField(null);
      await new Promise<void>(resolve => setTimeout(resolve, 180));

      let overlayBase64: string | null = null;
      try {
        const captured = await overlayShot.current?.capture?.();
        if (typeof captured === 'string' && captured.length > 0) {
          overlayBase64 = captured;
        }
      } catch (err) {
        console.warn('overlay capture skipped:', err);
      }

      const remoteMp4Url = await (exportEditedVideo as any)(
        currentTemplate.mediaUrl,
        overlayBase64,
        audioTrack?.uri ?? null,
      );
      return downloadRemoteMediaToCache(
        remoteMp4Url,
        `digitalpost-video-${Date.now()}.mp4`,
      );
    }

    if (hasAudioTrack && audioTrack?.uri) {
      const imageBase64 = await capturePosterBase64();
      if (!imageBase64) return null;

      const res = await API.post('/templates/export-image-video', {
        imageBase64,
        audioUrl: audioTrack.uri,
        volume: audioTrack.volume ?? 1,
        duration: 15,
      });

      const remoteMp4Url =
        res.data?.videoUrl ||
        res.data?.url ||
        res.data?.data?.videoUrl ||
        res.data?.data?.url;

      if (!remoteMp4Url || typeof remoteMp4Url !== 'string') {
        throw new Error('Video URL not returned by server');
      }

      return downloadRemoteMediaToCache(
        remoteMp4Url,
        `digitalpost-audio-video-${Date.now()}.mp4`,
      );
    }

    return null;
  };

  const saveStaticPhotoPost = async () => {
    const uri = await capturePoster();
    if (!uri) {
      Alert.alert('Download failed', 'Post could not be captured.');
      return;
    }

    const portablePreview = await capturePortableDataUri();

    const saved: any = await CameraRoll.saveAsset(uri, {
      type: 'photo',
      album: 'DigitalPost',
    });

    const savedUri: string = saved?.node?.image?.uri ?? uri;
    const state = buildState();

    const downloadId = makeId();
    await addDownload({
      id: downloadId,
      title: titleFromTexts(texts),
      createdAt: Date.now(),
      uri: savedUri,
      data: state,
    });

    const remoteId = await syncPostToServer({
      title: titleFromTexts(texts),
      state,
      status: 'published',
      portableImageUrl: portablePreview,
    });
    if (remoteId && remoteId !== downloadId) {
      await deleteDownload(downloadId);
      await addDownload({
        id: String(remoteId),
        title: titleFromTexts(texts),
        createdAt: Date.now(),
        uri: savedUri,
        data: state,
      });
    }

    await recordImageDownload();

    Alert.alert('Success!', 'Post saved to gallery and your account.', [
      { text: 'OK' },
      { text: 'Share Now', onPress: () => sharePost() },
    ]);
  };

  const savePost = async () => {
    if (isExportingMedia) return;

    const quota = await checkCanDownload().catch(() => ({
      canDownload: true,
      isSubscribed: isSubscribedUser,
    }));
    setIsSubscribedUser(Boolean(quota?.isSubscribed));
    if (!quota.canDownload) {
      setShowSubscriptionModal(true);
      return;
    }

    const hasPerm = await requestStorageSavePermission();
    if (!hasPerm) {
      Alert.alert(
        'Permission Denied',
        'Storage permission is required to save posts to your gallery.',
      );
      return;
    }

    setIsExportingMedia(true);
    try {
      if (isVideoOutput) {
        let localVideoUri: string | null = null;
        try {
          localVideoUri = await exportCompositedVideoToCache();
        } catch (exportErr: any) {
          if (!isVideoCanvas && hasAudioTrack) {
            Alert.alert(
              'Audio Video Export',
              'Server video export endpoint (/templates/export-image-video) is not ready yet. Do you want to save this as a Photo instead?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Save Photo',
                  onPress: () => {
                    saveStaticPhotoPost().catch(() => { });
                  },
                },
              ],
            );
            return;
          }
          throw exportErr;
        }

        if (!localVideoUri) {
          Alert.alert('Video export failed', 'Could not prepare video for download.');
          return;
        }

        const savedVideo: any = await CameraRoll.saveAsset(localVideoUri, {
          type: 'video',
          album: 'DigitalPost',
        });
        const savedVideoUri: string = savedVideo?.node?.image?.uri ?? localVideoUri;

        const downloadId = makeId();
        const postTitle = titleFromTexts(texts) || currentTemplate?.title || 'Video Post';
        const state = buildState();

        await addDownload({
          id: downloadId,
          title: postTitle,
          createdAt: Date.now(),
          uri: savedVideoUri,
          data: state,
        });

        const portablePreview = await capturePortableDataUri();
        const remoteId = await syncPostToServer({
          title: postTitle,
          state,
          status: 'published',
          portableImageUrl: portablePreview,
        });
        if (remoteId && remoteId !== downloadId) {
          await deleteDownload(downloadId);
          await addDownload({
            id: String(remoteId),
            title: postTitle,
            createdAt: Date.now(),
            uri: savedVideoUri,
            data: state,
          });
        }

        await recordImageDownload();

        Alert.alert('Video Saved!', 'Video saved to gallery and your account.', [
          { text: 'OK' },
          { text: 'Share Now', onPress: () => sharePost() },
        ]);
        return;
      }

      await saveStaticPhotoPost();
    } catch (error) {
      console.warn('save failed', error);
      Alert.alert('Download failed', 'Failed to save to gallery.');
    } finally {
      setIsExportingMedia(false);
    }
  };

  const sharePost = async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      if (isVideoOutput) {
        const localVideoUri = await exportCompositedVideoToCache();
        if (!localVideoUri) {
          Alert.alert('Share failed', 'Video could not be prepared.');
          return;
        }
        await Share.open({
          url: localVideoUri,
          type: 'video/mp4',
          title: `${APP_NAME} video`,
          message: buildShareMessage(),
          filename: `video-${Date.now()}.mp4`,
          failOnCancel: false,
        });
        return;
      }

      const uri = await capturePoster();
      if (!uri) {
        Alert.alert('Share failed', 'Post could not be captured.');
        return;
      }

      await Share.open({
        url: uri,
        type: 'image/png',
        title: `${APP_NAME} post`,
        message: buildShareMessage(),
        filename: `post-${Date.now()}`,
        failOnCancel: false,
      });
    } catch (error) {
      console.warn('share failed', error);
      Alert.alert('Share failed', 'Share failed. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  const changeTool = (key: ToolKey) => {
    if (key !== 'Text') {
      Keyboard.dismiss();
      setFocusTextId(null);
    }

    if (key === 'Templates') {
      setActiveTool('Templates');
      return;
    }

    if (key === 'Frame') {
      setActiveTool('Frame');
      loadSavedFrames();
      loadFrameFooterMeta();
      return;
    }

    if (key === 'Text') {
      setActiveTool('Text');
      if (!activeUserText && userTexts.length === 0) {
        addText('Your Text Here');
      } else if (!activeUserText && userTexts.length > 0) {
        setActiveTextId(userTexts[userTexts.length - 1].id);
      }
      return;
    }

    if (key === 'Image') {
      setActiveTool('Image');
      if (!posterImage) pickImage();
      return;
    }

    if (key === 'Background') {
      setShowBackgroundScreen(true);
      return;
    }

    if (key === 'Stickers') {
      setShowStickerScreen(true);
      return;
    }

    if (key === 'Crop') {
      setActiveTool('Crop');
      openCropModal();
      return;
    }

    if (key === 'PostCraft') {
      setActiveTool('PostCraft');
      return;
    }

    setActiveTool(key);
  };

  const handleLightFrame = () => {
    pushHistory();
    setBackgroundId(null);
    setBackgroundCustomSource(null);
    setBackground(LIGHT_BACKGROUND);
    setMode(LIGHT_MODE);
  };

  const handleDarkFrame = () => {
    pushHistory();
    setBackgroundId(null);
    setBackgroundCustomSource(null);
    setBackground(DARK_BACKGROUND);
    setMode(DARK_MODE);
  };

  const handleRefreshFrame = async () => {
    await Promise.all([loadSavedFrames(), loadFrameFooterMeta(), loadBusiness()]);
    setFrameRefreshKey(k => k + 1);
  };

  const handleDoneEditing = () => {
    Keyboard.dismiss();
    setFocusTextId(null);
    setTexts(items => items.filter(item => item.value.trim() !== ''));
  };

  const handleTextFocus = (id: string) => {
    setActiveTextId(id);
    setActiveStickerId(null);
    setIsLogoSelected(false);
    if (!id.startsWith('frame-')) setActiveTool('Text');
  };

  // ==================== GALLERY-STYLE 8-HANDLE + MOVE CROP ====================
  const cropLiveRef = useRef({ cropRect, containRect });
  cropLiveRef.current = { cropRect, containRect };
  const cropStartRef = useRef(cropRect);

  const makeCropPan = (
    onDelta: (
      dxNorm: number,
      dyNorm: number,
      start: { x: number; y: number; width: number; height: number },
    ) => { x: number; y: number; width: number; height: number },
  ) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: () => {
        cropStartRef.current = { ...cropLiveRef.current.cropRect };
      },
      onPanResponderMove: (_, gesture) => {
        const { containRect: cr } = cropLiveRef.current;
        if (cr.width <= 0 || cr.height <= 0) return;
        const dxNorm = gesture.dx / cr.width;
        const dyNorm = gesture.dy / cr.height;
        setCropRect(onDelta(dxNorm, dyNorm, cropStartRef.current));
      },
    });

  const cropMovePan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => ({
        ...s,
        x: clamp(s.x + dx, 0, 1 - s.width),
        y: clamp(s.y + dy, 0, 1 - s.height),
      })),
    [],
  );

  const cropTopPan = useMemo(
    () =>
      makeCropPan((_dx, dy, s) => {
        const bottomEdge = s.y + s.height;
        const newY = clamp(s.y + dy, 0, bottomEdge - MIN_CROP_SIZE);
        return { x: s.x, y: newY, width: s.width, height: bottomEdge - newY };
      }),
    [],
  );

  const cropBottomPan = useMemo(
    () =>
      makeCropPan((_dx, dy, s) => ({
        ...s,
        height: clamp(s.height + dy, MIN_CROP_SIZE, 1 - s.y),
      })),
    [],
  );

  const cropLeftPan = useMemo(
    () =>
      makeCropPan((dx, _dy, s) => {
        const rightEdge = s.x + s.width;
        const newX = clamp(s.x + dx, 0, rightEdge - MIN_CROP_SIZE);
        return { x: newX, y: s.y, width: rightEdge - newX, height: s.height };
      }),
    [],
  );

  const cropRightPan = useMemo(
    () =>
      makeCropPan((dx, _dy, s) => ({
        ...s,
        width: clamp(s.width + dx, MIN_CROP_SIZE, 1 - s.x),
      })),
    [],
  );

  const cropTLPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const right = s.x + s.width;
        const bottomEdge = s.y + s.height;
        const newX = clamp(s.x + dx, 0, right - MIN_CROP_SIZE);
        const newY = clamp(s.y + dy, 0, bottomEdge - MIN_CROP_SIZE);
        return { x: newX, y: newY, width: right - newX, height: bottomEdge - newY };
      }),
    [],
  );

  const cropTRPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const bottomEdge = s.y + s.height;
        const newY = clamp(s.y + dy, 0, bottomEdge - MIN_CROP_SIZE);
        const newW = clamp(s.width + dx, MIN_CROP_SIZE, 1 - s.x);
        return { x: s.x, y: newY, width: newW, height: bottomEdge - newY };
      }),
    [],
  );

  const cropBLPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const right = s.x + s.width;
        const newX = clamp(s.x + dx, 0, right - MIN_CROP_SIZE);
        const newH = clamp(s.height + dy, MIN_CROP_SIZE, 1 - s.y);
        return { x: newX, y: s.y, width: right - newX, height: newH };
      }),
    [],
  );

  const cropBRPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => ({
        x: s.x,
        y: s.y,
        width: clamp(s.width + dx, MIN_CROP_SIZE, 1 - s.x),
        height: clamp(s.height + dy, MIN_CROP_SIZE, 1 - s.y),
      })),
    [],
  );

  const isLightActive = !backgroundId && background === LIGHT_BACKGROUND;
  const isDarkActive = !backgroundId && background === DARK_BACKGROUND;
  const activeFilterOverlay =
    PHOTO_FILTERS.find(f => f.id === photoFilter)?.overlay ?? 'transparent';

  if (showFrames) {
    return (
      <FramesScreen
        onBack={() => {
          setShowFrames(false);
          loadSavedFrames();
          loadFrameFooterMeta();
        }}
        onSelectFrames={newlySelected => {
          if (newlySelected.length > 0) {
            selectFrame(newlySelected[0]);
          }
        }}
      />
    );
  }

  if (showBackgroundScreen) {
    return (
      <BackgroundScreen
        onBack={() => setShowBackgroundScreen(false)}
        onSelectBackground={bg => {
          pushHistory();
          setBackgroundId(bg.id);
          setBackgroundCustomSource(bg.source);
          setShowBackgroundScreen(false);
        }}
      />
    );
  }

  if (showStickerScreen) {
    return (
      <StickerScreen
        onBack={() => setShowStickerScreen(false)}
        onSelectSticker={(sticker: Sticker) => {
          pushHistory();
          setShowStickerScreen(false);
          const newSticker: CanvasSticker = {
            id: makeId(),
            emoji: sticker.emoji,
            text: sticker.text,
            url: sticker.url,
            x: 0.4,
            y: 0.4,
            size: 64,
            rotation: 0,
            opacity: 1,
            isLocked: false,
            isHidden: false,
          };
          setStickers(prev => [...prev, newSticker]);
          setActiveStickerId(newSticker.id);
          setActiveTextId(null);
          setIsLogoSelected(false);
          setActiveTool('Stickers');
        }}
      />
    );
  }

  const cropBoxLeft = containRect.left + cropRect.x * containRect.width;
  const cropBoxTop = containRect.top + cropRect.y * containRect.height;
  const cropBoxW = cropRect.width * containRect.width;
  const cropBoxH = cropRect.height * containRect.height;
  const selectedLayerId =
    activeTextId || activeStickerId || (isLogoSelected ? 'layer-logo' : null);

  const wmDiagSize = Math.ceil(
    Math.sqrt(posterWidth * posterWidth + posterHeight * posterHeight) * 1.45,
  );
  const wmLabelText = (
    watermarkConfig.text?.trim() ||
    business?.businessName?.trim() ||
    APP_NAME
  ).toUpperCase();
  const wmLogoSize = Math.max(26, (watermarkConfig.fontSize ?? 18) * 2.1);

  const activeFrameSlot =
    mergedFrameSlots && selectedFrameField
      ? mergedFrameSlots[selectedFrameField]
      : null;

  const activeFrameFieldTextValue =
    selectedFrameField === 'brandTitle'
      ? resolvedFrameTitle
      : selectedFrameField === 'phone'
        ? resolvedFramePhone
        : selectedFrameField === 'email'
          ? resolvedFrameEmail
          : selectedFrameField === 'address'
            ? resolvedFrameAddress
            : '';

  const framedMediaHeight = Math.round(posterHeight * (1 - FRAME_FOOTER_HEIGHT_RATIO));

  return (
    <View style={styles.root}>
      {/* Invisible background audio player */}
      {audioTrack?.uri &&
        isScreenFocused &&
        activeTool !== 'Audio' &&
        !isExportingMedia &&
        !isSharing && (
          <Video
            source={{ uri: audioTrack.uri }}
            paused={false}
            volume={audioTrack.volume ?? 1.0}
            repeat
            playInBackground={false}
            style={canvasStyles.hiddenAudioPlayer}
            onError={err => console.warn('Audio playback error:', err)}
          />
        )}

      {/* Top Bar */}
      <View style={styles.topbar}>
        <View style={styles.topActions}>
          <Pressable style={styles.topIcon} onPress={goBack}>
            <Icon name="chevron-back" size={18} color={colors.text} />
          </Pressable>

          <View style={styles.spacer} />

          <Pressable
            style={styles.headerActionBtn}
            onPress={() => setShowLayerModal(true)}
          >
            <Icon name="layers-outline" size={14} color={colors.text} />
            <Text style={styles.headerActionText}>Layers</Text>
          </Pressable>

          <Pressable
            style={[
              styles.headerActionBtn,
              watermarkConfig.enabled && styles.frameActionBtnActive,
            ]}
            onPress={() => setShowWatermarkModal(true)}
          >
            <Icon
              name="color-fill-outline"
              size={14}
              color={watermarkConfig.enabled ? '#FFFFFF' : colors.text}
            />
            <Text
              style={[
                styles.headerActionText,
                watermarkConfig.enabled && styles.frameActionTextActive,
              ]}
            >
              Watermark
            </Text>
          </Pressable>

          <Pressable
            style={[styles.topButton, styles.draftButton]}
            onPress={() => setShowDraftsModal(true)}
          >
            <Icon name="save-outline" size={13} color="#FFFFFF" />
            <Text style={styles.topButtonText}>Draft</Text>
          </Pressable>

          <Pressable
            style={[styles.topButton, styles.downloadButton]}
            onPress={savePost}
            disabled={isExportingMedia}
          >
            {isExportingMedia ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Icon name="download-outline" size={13} color="#FFFFFF" />
            )}
            <Text style={styles.topButtonText}>
              {isExportingMedia ? 'Saving...' : isVideoOutput ? 'Export' : 'Save'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Quick Bar */}
      <View style={styles.quickBar}>
        <View style={styles.quickBarLeft}>
          <Pressable
            style={[styles.miniBtn, undoStack.length === 0 && styles.miniBtnDisabled]}
            onPress={handleUndo}
            disabled={undoStack.length === 0}
          >
            <Icon name="arrow-undo-outline" size={13} color={colors.text} />
            <Text style={styles.miniBtnText}>Undo</Text>
          </Pressable>

          <Pressable
            style={[styles.miniBtn, redoStack.length === 0 && styles.miniBtnDisabled]}
            onPress={handleRedo}
            disabled={redoStack.length === 0}
          >
            <Icon name="arrow-redo-outline" size={13} color={colors.text} />
            <Text style={styles.miniBtnText}>Redo</Text>
          </Pressable>
        </View>

        {isKeyboardOpen ? (
          <Pressable
            style={[styles.miniBtn, styles.miniBtnActive]}
            onPress={handleDoneEditing}
          >
            <Icon name="checkmark" size={13} color="#FFFFFF" />
            <Text style={[styles.miniBtnText, styles.miniBtnTextActive]}>Done</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.miniBtn} onPress={sharePost} disabled={isSharing}>
            {isSharing ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Icon name="share-social-outline" size={13} color={colors.text} />
            )}
            <Text style={styles.miniBtnText}>Share</Text>
          </Pressable>
        )}
      </View>

      {/* PINNED LIVE CANVAS */}
      <View style={styles.pinnedCanvasArea}>
        <ViewShot
          ref={shot}
          options={{ format: 'png', quality: 1, result: 'tmpfile' }}
          style={[
            styles.poster,
            { width: posterWidth, height: posterHeight, backgroundColor: background },
          ]}
        >
          {backgroundImage != null && (
            <>
              <Image
                source={backgroundImage}
                style={canvasStyles.fillImage}
                resizeMode="cover"
              />
              <View
                style={[canvasStyles.fill, { backgroundColor: BACKGROUND_OVERLAY }]}
              />
            </>
          )}

          {activeSvgTemplate != null && (
            <View style={canvasStyles.fill} pointerEvents="none">
              <SvgTemplateArtwork
                template={activeSvgTemplate}
                primaryColor={svgPrimaryColor ?? undefined}
                accentColor={svgAccentColor ?? undefined}
              />
            </View>
          )}

          {posterImage && (
            <View style={[canvasStyles.fill, { overflow: 'hidden' }]}>
              <Image
                source={{ uri: posterImage }}
                style={[
                  frame
                    ? {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: posterWidth,
                      height: framedMediaHeight,
                    }
                    : canvasStyles.fillImage,
                  { opacity: photoOpacity },
                ]}
                resizeMode={photoFit}
              />
              {activeFilterOverlay !== 'transparent' && (
                <View
                  style={[
                    frame
                      ? {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: posterWidth,
                        height: framedMediaHeight,
                      }
                      : canvasStyles.fill,
                    { backgroundColor: activeFilterOverlay },
                  ]}
                  pointerEvents="none"
                />
              )}
            </View>
          )}

          {templateImage != null && (
            <View
              style={[canvasStyles.fill, { overflow: 'hidden' }]}
              {...templatePanResponder.panHandlers}
            >
              <Image
                source={
                  typeof templateImage === 'string'
                    ? { uri: templateImage }
                    : templateImage
                }
                style={[
                  frame
                    ? {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: posterWidth,
                      height: framedMediaHeight,
                    }
                    : canvasStyles.fillImage,
                  glassOn && canvasStyles.templateImageGlassOn,
                  (templateScale !== 1 ||
                    templateOffset.x !== 0 ||
                    templateOffset.y !== 0) && {
                    transform: [
                      { translateX: templateOffset.x },
                      { translateY: templateOffset.y },
                      { scale: templateScale },
                    ],
                  },
                ]}
                blurRadius={GLASS_BLUR}
                resizeMode={photoFit}
              />

              {isVideoCanvas && currentTemplate?.mediaUrl && (
                <Video
                  source={{ uri: currentTemplate.mediaUrl }}
                  style={
                    frame
                      ? {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: posterWidth,
                        height: framedMediaHeight,
                      }
                      : canvasStyles.fillImage
                  }
                  resizeMode="cover"
                  repeat
                  muted={Boolean(audioTrack)}
                />
              )}

              {glassOn && (
                <View
                  style={[
                    frame
                      ? {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: posterWidth,
                        height: framedMediaHeight,
                      }
                      : canvasStyles.fill,
                    { backgroundColor: GLASS_TINT },
                  ]}
                />
              )}
            </View>
          )}

          <ViewShot
            ref={overlayShot}
            options={{ format: 'png', quality: 1, result: 'base64' }}
            style={canvasStyles.fill}
          >
            {/* Frame Canvas */}
            {frame && (
              <View
                style={[canvasStyles.fill, { zIndex: 5 }]}
                pointerEvents="box-none"
              >
                {frame.artisticLayout ? (
                  <ArtisticFrameCanvas
                    frame={frame}
                    posterUri={posterImage || templateUri}
                    phone={resolvedFramePhone}
                    email={resolvedFrameEmail}
                    address={resolvedFrameAddress}
                    website={business?.website || undefined}
                    brandTitle={resolvedFrameTitle}
                    logoUri={customLogoUri || business?.logo || undefined}
                    layoutOverrides={frameLayoutOverrides}
                  />
                ) : (
                  <View style={canvasStyles.fill} pointerEvents="none">
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        { borderWidth: 6, borderColor: frame.accent || '#EA580C' },
                      ]}
                    />
                  </View>
                )}

                {!isExportingMedia &&
                  activeTool === 'Frame' &&
                  mergedFrameSlots &&
                  FRAME_ALL_FIELDS.map(fKey => (
                    <DraggableFrameSlot
                      key={`fslot-${fKey}`}
                      fieldKey={fKey}
                      slot={mergedFrameSlots[fKey]}
                      canvasWidth={posterWidth}
                      canvasHeight={posterHeight}
                      isSelected={selectedFrameField === fKey}
                      onSelect={key => {
                        setSelectedFrameField(key);
                        setActiveTextId(null);
                        setActiveStickerId(null);
                        setIsLogoSelected(false);
                      }}
                      onDragStart={() => pushHistory(`frame-${fKey}`)}
                      onMove={(key, x, y) => updateFrameSlot(key, { x, y }, false)}
                    />
                  ))}
              </View>
            )}

            {/* Watermark */}
            {watermarkConfig.enabled && (
              <View
                style={[
                  canvasStyles.fill,
                  {
                    zIndex: 950,
                    justifyContent: watermarkConfig.isTiled
                      ? 'center'
                      : watermarkConfig.position.includes('top')
                        ? 'flex-start'
                        : watermarkConfig.position.includes('bottom')
                          ? 'flex-end'
                          : 'center',
                    alignItems: watermarkConfig.isTiled
                      ? 'center'
                      : watermarkConfig.position.includes('left')
                        ? 'flex-start'
                        : watermarkConfig.position.includes('right')
                          ? 'flex-end'
                          : 'center',
                    padding: watermarkConfig.isTiled ? 0 : 16,
                  },
                ]}
                pointerEvents="none"
              >
                {watermarkConfig.isTiled ? (
                  <View
                    style={{
                      width: wmDiagSize,
                      height: wmDiagSize,
                      justifyContent: 'space-evenly',
                      opacity: watermarkConfig.opacity ?? 0.28,
                      transform: [{ rotate: `${watermarkConfig.rotation ?? -38}deg` }],
                    }}
                  >
                    {Array.from({ length: 8 }).map((_, rowIdx) => (
                      <View
                        key={rowIdx}
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-around',
                          alignItems: 'center',
                          paddingLeft: rowIdx % 2 === 1 ? wmDiagSize * 0.08 : 0,
                          paddingRight: rowIdx % 2 === 0 ? wmDiagSize * 0.08 : 0,
                        }}
                      >
                        {Array.from({ length: 4 }).map((__, colIdx) => (
                          <View
                            key={colIdx}
                            style={{
                              alignItems: 'center',
                              justifyContent: 'center',
                              paddingHorizontal: 10,
                            }}
                          >
                            {watermarkConfig.type === 'image' && watermarkConfig.imageUri ? (
                              <Image
                                source={{ uri: toImageSource(watermarkConfig.imageUri) }}
                                style={{ width: wmLogoSize, height: wmLogoSize }}
                                resizeMode="contain"
                              />
                            ) : (
                              <Text
                                numberOfLines={1}
                                style={{
                                  color: watermarkConfig.color ?? '#6B7280',
                                  fontSize: watermarkConfig.fontSize ?? 16,
                                  fontWeight: '600',
                                  letterSpacing: 2.2,
                                }}
                              >
                                {wmLabelText}
                              </Text>
                            )}
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : watermarkConfig.type === 'image' && watermarkConfig.imageUri ? (
                  <Image
                    source={{ uri: toImageSource(watermarkConfig.imageUri) }}
                    style={{
                      width: Math.max(48, (watermarkConfig.fontSize ?? 18) * 3.5),
                      height: Math.max(48, (watermarkConfig.fontSize ?? 18) * 3.5),
                      opacity: watermarkConfig.opacity ?? 0.5,
                      transform: [{ rotate: `${watermarkConfig.rotation ?? 0}deg` }],
                    }}
                    resizeMode="contain"
                  />
                ) : (
                  <Text
                    style={{
                      color: watermarkConfig.color ?? '#6B7280',
                      fontSize: watermarkConfig.fontSize ?? 18,
                      fontWeight: '700',
                      letterSpacing: 2,
                      opacity: watermarkConfig.opacity ?? 0.5,
                      transform: [{ rotate: `${watermarkConfig.rotation ?? 0}deg` }],
                    }}
                  >
                    {wmLabelText}
                  </Text>
                )}
              </View>
            )}

            {logoConfig.enabled && logoConfig.uri && (
              <DraggableLogo
                config={logoConfig}
                width={posterWidth}
                height={posterHeight}
                isSelected={isLogoSelected}
                onSelect={() => {
                  setIsLogoSelected(true);
                  setActiveTextId(null);
                  setActiveStickerId(null);
                }}
                onDragStart={() => pushHistory()}
                onMove={(x, y) => setLogoConfig(prev => ({ ...prev, x, y }))}
                onDelete={() => {
                  pushHistory();
                  setLogoConfig(prev => ({ ...prev, enabled: false }));
                }}
              />
            )}

            {stickers.map(st => (
              <DraggableSticker
                key={st.id}
                item={st}
                width={posterWidth}
                height={posterHeight}
                isSelected={st.id === activeStickerId}
                onSelect={() => {
                  setActiveStickerId(st.id);
                  setActiveTextId(null);
                  setIsLogoSelected(false);
                  setActiveTool('Stickers');
                }}
                onDragStart={() => pushHistory()}
                onMove={(id, x, y) =>
                  setStickers(items => items.map(s => (s.id === id ? { ...s, x, y } : s)))
                }
                onDelete={id => {
                  pushHistory();
                  setStickers(items => items.filter(s => s.id !== id));
                }}
              />
            ))}

            <View style={canvasStyles.fill} pointerEvents="box-none">
              {userTexts.map(item => (
                <DraggableText
                  key={item.id}
                  item={item}
                  width={posterWidth}
                  height={posterHeight}
                  isSelected={item.id === activeTextId}
                  autoFocus={item.id === focusTextId}
                  placeholderColor={placeholderColor}
                  onFocus={() => handleTextFocus(item.id)}
                  onDragStart={() => pushHistory()}
                  onChange={value => updateText(item.id, value)}
                  onMove={moveText}
                  onDelete={deleteTextById}
                />
              ))}
            </View>
          </ViewShot>
        </ViewShot>
      </View>

      {/* SCROLLABLE CONTROLS AREA BELOW CANVAS */}
      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          style={styles.controlsScroll}
          contentContainerStyle={styles.controlsContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
        >
          {/* Multi-Page Switcher Bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 10,
              paddingVertical: 7,
              backgroundColor: colors.iconBg,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              gap: 8,
            }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, alignItems: 'center' }}
            >
              {framesList.map((fItem, fIdx) => {
                const isFActive = fIdx === activeFrameIndex;
                return (
                  <TouchableOpacity
                    key={fItem.id}
                    onPress={() => switchFrame(fIdx)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 8,
                      backgroundColor: isFActive ? PURPLE_COLOR : colors.card,
                      borderWidth: 1,
                      borderColor: isFActive ? PURPLE_COLOR : colors.border,
                      gap: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: isFActive ? '#FFFFFF' : colors.text,
                      }}
                    >
                      {fItem.name || `Page ${fIdx + 1}`}
                    </Text>
                    {framesList.length > 1 && isFActive && (
                      <TouchableOpacity onPress={removeCurrentFrame} hitSlop={8}>
                        <Icon name="close" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                onPress={addNewFrameInstance}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 8,
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: PURPLE_COLOR,
                  gap: 4,
                }}
              >
                <Icon name="add" size={13} color={PURPLE_COLOR} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: PURPLE_COLOR }}>
                  Add Page
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={duplicateCurrentFrame}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 8,
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 4,
                }}
              >
                <Icon name="copy-outline" size={13} color={colors.text} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>
                  Duplicate
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* ================= TEMPLATES PANEL ================= */}
          {activeTool === 'Templates' && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="albums-outline" size={18} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>
                  {type === 'logo'
                    ? 'Logo Templates'
                    : type === 'card'
                      ? 'Card Templates'
                      : 'Templates'}
                </Text>
                {activeSvgTemplate && (
                  <Pressable
                    onPress={() => {
                      pushHistory();
                      setSvgTemplateId(null);
                    }}
                    style={[styles.chip, { minHeight: 28, borderColor: DELETE_COLOR }]}
                  >
                    <Text style={[styles.chipText, { color: DELETE_COLOR }]}>Clear</Text>
                  </Pressable>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {(type === 'logo'
                  ? ([{ key: 'logo', label: 'Logo' }] as const)
                  : type === 'card'
                    ? ([
                      { key: 'business_card', label: 'Business Card' },
                      { key: 'icard', label: 'iCard' },
                    ] as const)
                    : ([
                      { key: 'all', label: 'All' },
                      { key: 'business_card', label: 'Business Card' },
                      { key: 'certificate', label: 'Certificate' },
                      { key: 'letterhead', label: 'Letterhead' },
                      { key: 'icard', label: 'iCard' },
                      { key: 'logo', label: 'Logo' },
                    ] as const)
                ).map(tab => {
                  const active = templateFilterCat === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setTemplateFilterCat(tab.key as any)}
                      style={[styles.chip, active && styles.chipActive, { minHeight: 30 }]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
              >
                {SVG_TEMPLATES.filter((t: { category: string }) => {
                  if (type === 'logo') return t.category === 'logo';
                  if (type === 'card') {
                    return templateFilterCat === 'icard'
                      ? t.category === 'icard'
                      : templateFilterCat === 'business_card'
                        ? t.category === 'business_card'
                        : t.category === 'business_card' || t.category === 'icard';
                  }
                  if (templateFilterCat === 'all') return true;
                  return t.category === templateFilterCat;
                }).map((tpl: SvgTemplateDef) => {
                  const w = tpl.aspectRatio < 1 ? 82 : 124;
                  const h = Math.round(w / tpl.aspectRatio);
                  const selected = svgTemplateId === tpl.id;
                  return (
                    <Pressable
                      key={tpl.id}
                      onPress={() => applySvgTemplate(tpl)}
                      style={{
                        borderRadius: 10,
                        overflow: 'hidden',
                        borderWidth: selected ? 2.5 : 1,
                        borderColor: selected ? PURPLE_COLOR : colors.border,
                      }}
                    >
                      <SvgTemplatePreview template={tpl} width={w} height={Math.min(h, 115)} />
                    </Pressable>
                  );
                })}
              </ScrollView>

              {activeSvgTemplate && (
                <>
                  <Text style={styles.sectionLabel}>Change Primary Color</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {SVG_COLOR_PRESETS.map((c: string) => {
                      const isSel = (svgPrimaryColor ?? '').toUpperCase() === c.toUpperCase();
                      return (
                        <Pressable
                          key={`prim-${c}`}
                          onPress={() => {
                            pushHistory();
                            setSvgPrimaryColor(c);
                          }}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: c },
                            isSel && styles.colorSwatchSelected,
                          ]}
                        >
                          {isSel && <Icon name="checkmark" size={14} color="#FFFFFF" />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Text style={styles.sectionLabel}>Change Accent Color</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {SVG_ACCENT_PRESETS.map((c: string) => {
                      const isSel = (svgAccentColor ?? '').toUpperCase() === c.toUpperCase();
                      return (
                        <Pressable
                          key={`acc-${c}`}
                          onPress={() => {
                            pushHistory();
                            setSvgAccentColor(c);
                          }}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: c },
                            isSel && styles.colorSwatchSelected,
                          ]}
                        >
                          {isSel && (
                            <Icon name="checkmark" size={14} color={c === '#F8FAFC' ? '#111827' : '#FFFFFF'} />
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              )}
            </View>
          )}

          {/* ================= TEXT STUDIO PANEL ================= */}
          {activeTool === 'Text' && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="text-outline" size={18} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>Text Studio</Text>

                <Pressable
                  onPress={() => addText('')}
                  style={[styles.chip, styles.chipActive, { minHeight: 30 }]}
                >
                  <Icon name="add" size={14} color="#FFFFFF" />
                  <Text style={[styles.chipText, styles.chipTextActive]}>Add Text</Text>
                </Pressable>

                {activeUserText && (
                  <>
                    <Pressable
                      onPress={duplicateActiveText}
                      style={[styles.chip, { minHeight: 30, paddingHorizontal: 8 }]}
                    >
                      <Icon name="copy-outline" size={14} color={colors.text} />
                    </Pressable>
                    <Pressable
                      onPress={deleteActiveText}
                      style={[styles.chip, { minHeight: 30, paddingHorizontal: 8, borderColor: DELETE_COLOR }]}
                    >
                      <Icon name="trash-outline" size={14} color={DELETE_COLOR} />
                    </Pressable>
                  </>
                )}
              </View>

              {userTexts.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {userTexts.map((t, idx) => {
                    const selected = t.id === activeTextId;
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => setActiveTextId(t.id)}
                        style={[
                          styles.chip,
                          selected && styles.chipActive,
                          { minHeight: 30, paddingHorizontal: 10 },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.chipText, selected && styles.chipTextActive, { maxWidth: 110 }]}
                        >
                          {t.value?.trim() || `Text ${idx + 1}`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}

              {activeUserText ? (
                <>
                  <Text style={styles.sectionLabel}>Formatting & Style</Text>
                  <View style={styles.formatRow}>
                    <Pressable
                      onPress={() =>
                        updateActiveText({
                          fontWeight:
                            activeUserText.fontWeight === '800' ||
                              activeUserText.fontWeight === '900' ||
                              activeUserText.fontWeight === 'bold'
                              ? '400'
                              : '800',
                        })
                      }
                      style={[
                        styles.formatIconBtn,
                        (activeUserText.fontWeight === '800' ||
                          activeUserText.fontWeight === '900' ||
                          activeUserText.fontWeight === 'bold') &&
                        styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          (activeUserText.fontWeight === '800' ||
                            activeUserText.fontWeight === '900' ||
                            activeUserText.fontWeight === 'bold') &&
                          styles.formatIconLabelActive,
                        ]}
                      >
                        B
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        updateActiveText({
                          fontStyle: activeUserText.fontStyle === 'italic' ? 'normal' : 'italic',
                        })
                      }
                      style={[
                        styles.formatIconBtn,
                        activeUserText.fontStyle === 'italic' && styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          { fontStyle: 'italic' },
                          activeUserText.fontStyle === 'italic' && styles.formatIconLabelActive,
                        ]}
                      >
                        I
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        const cur = activeUserText.textDecorationLine ?? 'none';
                        const hasStrike = cur.includes('line-through');
                        const hasUnder = cur.includes('underline');
                        const next = hasUnder
                          ? hasStrike
                            ? 'line-through'
                            : 'none'
                          : hasStrike
                            ? 'underline line-through'
                            : 'underline';
                        updateActiveText({ textDecorationLine: next });
                      }}
                      style={[
                        styles.formatIconBtn,
                        (activeUserText.textDecorationLine ?? '').includes('underline') &&
                        styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          { textDecorationLine: 'underline' },
                          (activeUserText.textDecorationLine ?? '').includes('underline') &&
                          styles.formatIconLabelActive,
                        ]}
                      >
                        U
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        const cur = activeUserText.textDecorationLine ?? 'none';
                        const hasStrike = cur.includes('line-through');
                        const hasUnder = cur.includes('underline');
                        const next = hasStrike
                          ? hasUnder
                            ? 'underline'
                            : 'none'
                          : hasUnder
                            ? 'underline line-through'
                            : 'line-through';
                        updateActiveText({ textDecorationLine: next });
                      }}
                      style={[
                        styles.formatIconBtn,
                        (activeUserText.textDecorationLine ?? '').includes('line-through') &&
                        styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          { textDecorationLine: 'line-through' },
                          (activeUserText.textDecorationLine ?? '').includes('line-through') &&
                          styles.formatIconLabelActive,
                        ]}
                      >
                        S
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        const order: CanvasText['textTransform'][] = [
                          'none',
                          'uppercase',
                          'capitalize',
                          'lowercase',
                        ];
                        const curIdx = order.indexOf(activeUserText.textTransform ?? 'none');
                        updateActiveText({ textTransform: order[(curIdx + 1) % order.length] });
                      }}
                      style={[
                        styles.formatIconBtn,
                        activeUserText.textTransform &&
                        activeUserText.textTransform !== 'none' &&
                        styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          { fontSize: 12 },
                          activeUserText.textTransform &&
                          activeUserText.textTransform !== 'none' &&
                          styles.formatIconLabelActive,
                        ]}
                      >
                        {activeUserText.textTransform === 'uppercase'
                          ? 'AA'
                          : activeUserText.textTransform === 'lowercase'
                            ? 'aa'
                            : 'Aa'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => updateActiveText({ textShadow: !activeUserText.textShadow })}
                      style={[
                        styles.formatIconBtn,
                        activeUserText.textShadow && styles.formatIconBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.formatIconLabel,
                          { fontSize: 11 },
                          activeUserText.textShadow && styles.formatIconLabelActive,
                        ]}
                      >
                        Shadow
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={styles.sectionLabel}>Font Style</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {FONT_STYLE_PRESETS.map(preset => {
                      const active =
                        activeUserText.fontFamily === preset.fontFamily &&
                        activeUserText.fontWeight === preset.fontWeight;
                      return (
                        <Pressable
                          key={preset.id}
                          onPress={() =>
                            updateActiveText({
                              fontFamily: preset.fontFamily,
                              fontWeight: preset.fontWeight,
                              letterSpacing: preset.letterSpacing,
                            })
                          }
                          style={[styles.fontPresetCard, active && styles.fontPresetCardActive]}
                        >
                          <Text
                            style={{
                              fontFamily: preset.fontFamily,
                              fontWeight: preset.fontWeight,
                              fontSize: 13,
                              color: active ? '#FFFFFF' : colors.text,
                            }}
                          >
                            {preset.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Text style={styles.sectionLabel}>Alignment</Text>
                  <View style={styles.formatRow}>
                    {(
                      [
                        { key: 'left', icon: 'reorder-three-outline', label: 'Left' },
                        { key: 'center', icon: 'menu-outline', label: 'Center' },
                        { key: 'right', icon: 'reorder-two-outline', label: 'Right' },
                        { key: 'justify', icon: 'list-outline', label: 'Justify' },
                      ] as const
                    ).map(item => {
                      const active = (activeUserText.align ?? 'center') === item.key;
                      return (
                        <Pressable
                          key={item.key}
                          onPress={() => updateActiveText({ align: item.key })}
                          style={[styles.chip, active && styles.chipActive, { minHeight: 33, paddingHorizontal: 10 }]}
                        >
                          <Icon name={item.icon as any} size={14} color={active ? '#FFFFFF' : colors.text} />
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}

                    <Pressable
                      onPress={() => updateActiveText({ x: (1 - TEXT_BOX_WIDTH) / 2, y: 0.45 })}
                      style={[styles.chip, { minHeight: 33, paddingHorizontal: 10 }]}
                    >
                      <Icon name="locate-outline" size={14} color={PURPLE_COLOR} />
                      <Text style={styles.chipText}>Center Box</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.sectionLabel}>Size, Spacing & Rotation</Text>
                  <View style={styles.formatRow}>
                    <View style={styles.stepperBox}>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({ fontSize: Math.max(8, (activeUserText.fontSize ?? 22) - 2) })
                        }
                      >
                        <Icon name="remove" size={15} color={colors.text} />
                      </Pressable>
                      <Text style={styles.stepperValue}>{activeUserText.fontSize ?? 22}px</Text>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({ fontSize: Math.min(76, (activeUserText.fontSize ?? 22) + 2) })
                        }
                      >
                        <Icon name="add" size={15} color={colors.text} />
                      </Pressable>
                    </View>

                    <View style={styles.stepperBox}>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({
                            letterSpacing: Math.max(-1, (activeUserText.letterSpacing ?? 0) - 0.5),
                          })
                        }
                      >
                        <Icon name="remove" size={14} color={colors.text} />
                      </Pressable>
                      <Text style={styles.stepperValue}>
                        Sp {(activeUserText.letterSpacing ?? 0).toFixed(1)}
                      </Text>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({
                            letterSpacing: Math.min(10, (activeUserText.letterSpacing ?? 0) + 0.5),
                          })
                        }
                      >
                        <Icon name="add" size={14} color={colors.text} />
                      </Pressable>
                    </View>

                    <View style={styles.stepperBox}>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({ rotation: (activeUserText.rotation ?? 0) - 5 })
                        }
                      >
                        <Icon name="refresh-outline" size={14} color={colors.text} />
                      </Pressable>
                      <Text style={styles.stepperValue}>{activeUserText.rotation ?? 0}°</Text>
                      <Pressable
                        style={styles.stepperBtn}
                        onPress={() =>
                          updateActiveText({ rotation: (activeUserText.rotation ?? 0) + 5 })
                        }
                      >
                        <Icon name="reload-outline" size={14} color={colors.text} />
                      </Pressable>
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, alignItems: 'center' }}
                  >
                    {FONT_SIZE_PRESETS.map(sz => {
                      const active = (activeUserText.fontSize ?? 22) === sz;
                      return (
                        <Pressable
                          key={sz}
                          onPress={() => updateActiveText({ fontSize: sz })}
                          style={[styles.chip, active && styles.chipActive, { minHeight: 28, paddingHorizontal: 10 }]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{sz}</Text>
                        </Pressable>
                      );
                    })}

                    <View style={{ width: 8 }} />
                    {[1, 0.75, 0.5].map(op => {
                      const active = (activeUserText.opacity ?? 1) === op;
                      return (
                        <Pressable
                          key={op}
                          onPress={() => updateActiveText({ opacity: op })}
                          style={[styles.chip, active && styles.chipActive, { minHeight: 28, paddingHorizontal: 9 }]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {Math.round(op * 100)}%
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Text style={styles.sectionLabel}>Text Color</Text>
                  <View style={styles.colorPaletteGrid}>
                    {TEXT_COLORS.map(color => {
                      const isSel = (activeUserText.color ?? '').toUpperCase() === color.toUpperCase();
                      const isLight =
                        color === '#FFFFFF' ||
                        color === '#F8FAFC' ||
                        color === '#CBD5E1' ||
                        color === '#FACC15';
                      return (
                        <Pressable
                          key={color}
                          onPress={() => updateActiveText({ color })}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: color },
                            isSel && styles.colorSwatchSelected,
                          ]}
                        >
                          {isSel && (
                            <Icon name="checkmark" size={15} color={isLight ? '#111827' : '#FFFFFF'} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={styles.sectionLabel}>Text Highlight Box</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {TEXT_BG_COLORS.map(bg => {
                      const isSel = (activeUserText.backgroundColor ?? 'transparent') === bg.value;
                      return (
                        <Pressable
                          key={bg.label}
                          onPress={() => updateActiveText({ backgroundColor: bg.value })}
                          style={[
                            styles.bgSwatchChip,
                            {
                              backgroundColor: isSel ? PURPLE_COLOR : colors.screen,
                              borderColor: isSel ? PURPLE_COLOR : colors.border,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.bgSwatchDot,
                              { backgroundColor: bg.value === 'transparent' ? colors.screen : bg.value },
                            ]}
                          />
                          <Text style={{ fontSize: 11, fontWeight: '700', color: isSel ? '#FFFFFF' : colors.text }}>
                            {bg.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              ) : (
                <Text style={styles.smallText}>
                  Tap "Add Text" or tap your text on the canvas to edit font, size, color, alignment, and style.
                </Text>
              )}
            </View>
          )}

          {/* ================= STICKER ADJUSTMENT PANEL ================= */}
          {activeSticker && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="happy-outline" size={18} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>Sticker Controls</Text>
                <Pressable onPress={() => setShowStickerScreen(true)} style={[styles.chip, { minHeight: 30 }]}>
                  <Icon name="add" size={14} color={colors.text} />
                  <Text style={styles.chipText}>More</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    pushHistory();
                    setStickers(prev => prev.filter(s => s.id !== activeSticker.id));
                    setActiveStickerId(null);
                  }}
                  style={[styles.chip, { minHeight: 30, borderColor: DELETE_COLOR }]}
                >
                  <Icon name="trash-outline" size={14} color={DELETE_COLOR} />
                </Pressable>
              </View>

              <View style={styles.formatRow}>
                <View style={styles.stepperBox}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setStickers(prev =>
                        prev.map(s =>
                          s.id === activeSticker.id ? { ...s, size: Math.max(28, s.size - 8) } : s,
                        ),
                      );
                    }}
                  >
                    <Icon name="remove" size={15} color={colors.text} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{activeSticker.size}px</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setStickers(prev =>
                        prev.map(s =>
                          s.id === activeSticker.id ? { ...s, size: Math.min(180, s.size + 8) } : s,
                        ),
                      );
                    }}
                  >
                    <Icon name="add" size={15} color={colors.text} />
                  </Pressable>
                </View>

                <View style={styles.stepperBox}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setStickers(prev =>
                        prev.map(s =>
                          s.id === activeSticker.id ? { ...s, rotation: (s.rotation ?? 0) - 10 } : s,
                        ),
                      );
                    }}
                  >
                    <Icon name="refresh-outline" size={14} color={colors.text} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{activeSticker.rotation ?? 0}°</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setStickers(prev =>
                        prev.map(s =>
                          s.id === activeSticker.id ? { ...s, rotation: (s.rotation ?? 0) + 10 } : s,
                        ),
                      );
                    }}
                  >
                    <Icon name="reload-outline" size={14} color={colors.text} />
                  </Pressable>
                </View>

                {[1, 0.7, 0.4].map(op => {
                  const active = (activeSticker.opacity ?? 1) === op;
                  return (
                    <Pressable
                      key={op}
                      onPress={() => {
                        pushHistory();
                        setStickers(prev =>
                          prev.map(s => (s.id === activeSticker.id ? { ...s, opacity: op } : s)),
                        );
                      }}
                      style={[styles.chip, active && styles.chipActive, { minHeight: 32, paddingHorizontal: 8 }]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {Math.round(op * 100)}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* ================= LOGO CONTROLS PANEL ================= */}
          {isLogoSelected && logoConfig.enabled && logoConfig.uri && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="business-outline" size={18} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>Brand Logo</Text>
                <Pressable onPress={pickLogo} style={[styles.chip, { minHeight: 30 }]}>
                  <Text style={styles.chipText}>Change</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    pushHistory();
                    setLogoConfig(prev => ({ ...prev, enabled: false }));
                    setIsLogoSelected(false);
                  }}
                  style={[styles.chip, { minHeight: 30, borderColor: DELETE_COLOR }]}
                >
                  <Icon name="trash-outline" size={14} color={DELETE_COLOR} />
                </Pressable>
              </View>
              <View style={styles.formatRow}>
                <View style={styles.stepperBox}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setLogoConfig(prev => ({ ...prev, size: Math.max(28, prev.size - 8) }));
                    }}
                  >
                    <Icon name="remove" size={15} color={colors.text} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{logoConfig.size}px</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => {
                      pushHistory();
                      setLogoConfig(prev => ({ ...prev, size: Math.min(180, prev.size + 8) }));
                    }}
                  >
                    <Icon name="add" size={15} color={colors.text} />
                  </Pressable>
                </View>

                {[1, 0.8, 0.5].map(op => (
                  <Pressable
                    key={op}
                    onPress={() => {
                      pushHistory();
                      setLogoConfig(prev => ({ ...prev, opacity: op }));
                    }}
                    style={[
                      styles.chip,
                      logoConfig.opacity === op && styles.chipActive,
                      { minHeight: 32, paddingHorizontal: 9 },
                    ]}
                  >
                    <Text style={[styles.chipText, logoConfig.opacity === op && styles.chipTextActive]}>
                      {Math.round(op * 100)}%
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* ================= FRAME TOOLBAR & EDITABLE FRAME LAYOUT ================= */}
          {activeTool === 'Frame' && (
            <View style={styles.frameToolbarContainer}>
              <View style={styles.frameToolbarRow}>
                <Pressable
                  style={[styles.frameActionBtn, isLightActive && styles.frameActionBtnActive]}
                  onPress={handleLightFrame}
                >
                  <Icon name="sunny-outline" size={12} color={isLightActive ? '#FFFFFF' : colors.text} />
                  <Text style={[styles.frameActionText, isLightActive && styles.frameActionTextActive]}>
                    LIGHT
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.frameActionBtn, isDarkActive && styles.frameActionBtnActive]}
                  onPress={handleDarkFrame}
                >
                  <Icon name="moon-outline" size={12} color={isDarkActive ? '#FFFFFF' : colors.text} />
                  <Text style={[styles.frameActionText, isDarkActive && styles.frameActionTextActive]}>
                    DARK
                  </Text>
                </Pressable>

                <Pressable style={styles.frameActionBtn} onPress={handleRefreshFrame}>
                  <Icon name="refresh-outline" size={12} color={colors.text} />
                  <Text style={styles.frameActionText}>REFRESH</Text>
                </Pressable>

                <Pressable style={styles.frameActionBtn} onPress={() => selectFrame(null)}>
                  <Icon name="close-circle-outline" size={12} color={colors.text} />
                  <Text style={styles.frameActionText}>NO FRAME</Text>
                </Pressable>

                <Pressable style={styles.frameActionBtn} onPress={pickLogo}>
                  <Icon name="business-outline" size={12} color={colors.text} />
                  <Text style={styles.frameActionText}>LOGO</Text>
                </Pressable>

                <Pressable style={styles.addMoreFramesBtn} onPress={() => setShowFrames(true)}>
                  <Icon name="add" size={12} color="#FFFFFF" />
                  <Text style={styles.addMoreFramesText}>MORE FRAMES</Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.frameThumbScroll}
              >
                <Pressable onPress={() => selectFrame(null)} style={styles.frameThumbWrap}>
                  <View style={[styles.frameThumbItem, !frame && styles.frameThumbActive]}>
                    <View style={styles.frameThumbPlaceholder}>
                      <Icon name="ban-outline" size={20} color={colors.subText} />
                    </View>
                  </View>
                  <Text numberOfLines={1} style={styles.frameThumbName}>None</Text>
                </Pressable>

                {savedFrames.map(item => {
                  const selected = frame?.id === item.id;
                  return (
                    <Pressable
                      key={`${item.id}-${frameRefreshKey}`}
                      onPress={() => selectFrame(item)}
                      style={styles.frameThumbWrap}
                    >
                      <View style={[styles.frameThumbItem, selected && styles.frameThumbActive]}>
                        {posterImage ? (
                          <Image
                            source={{ uri: posterImage }}
                            style={canvasStyles.absoluteFill}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={canvasStyles.absoluteFillWhite} />
                        )}

                        <FrameThumbnail
                          frame={item}
                          business={business}
                          height={68}
                          aspectRatio={1}
                          transparent
                          isThumbnail
                          posterUri={posterImage || templateUri}
                          customPhone={resolvedFramePhone}
                          customEmail={resolvedFrameEmail}
                          customAddress={resolvedFrameAddress}
                          customTitle={resolvedFrameTitle}
                        />
                      </View>
                      <Text numberOfLines={1} style={styles.frameThumbName}>
                        {item.name || 'Frame'}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* EDITABLE FRAME ELEMENTS */}
              {frame && mergedFrameSlots && (
                <View style={styles.frameEditorBox}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text style={styles.sectionLabel}>
                      Edit Frame Layout (Drag on canvas or tap below)
                    </Text>
                    {Object.keys(frameLayoutOverrides).length > 0 && (
                      <Pressable
                        onPress={() => {
                          pushHistory();
                          setFrameLayoutOverrides({});
                        }}
                      >
                        <Text style={{ color: PURPLE_COLOR, fontSize: 11, fontWeight: '800' }}>
                          Reset Layout
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {FRAME_ALL_FIELDS.map(fKey => {
                      const active = selectedFrameField === fKey;
                      const isHidden = mergedFrameSlots[fKey].hidden;
                      return (
                        <Pressable
                          key={`pick-${fKey}`}
                          onPress={() => setSelectedFrameField(fKey)}
                          style={[
                            styles.chip,
                            active && styles.chipActive,
                            { minHeight: 30, opacity: isHidden ? 0.55 : 1 },
                          ]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {FRAME_FIELD_LABELS[fKey]}
                            {isHidden ? ' (Off)' : ''}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  {selectedFrameField && activeFrameSlot && (
                    <>
                      <Text style={styles.sectionLabel}>
                        Move {FRAME_FIELD_LABELS[selectedFrameField]} Place
                      </Text>
                      <View style={styles.chipRow}>
                        {(
                          [
                            { id: 'top-left', label: 'Top Left' },
                            { id: 'top-center', label: 'Top Center' },
                            { id: 'top-right', label: 'Top Right' },
                            { id: 'bottom-left', label: 'Bot Left' },
                            { id: 'bottom-center', label: 'Bot Center' },
                            { id: 'bottom-right', label: 'Bot Right' },
                          ] as const
                        ).map(pos => (
                          <Pressable
                            key={pos.id}
                            onPress={() => moveFrameFieldPreset(selectedFrameField, pos.id)}
                            style={[styles.chip, { minHeight: 29, paddingHorizontal: 8 }]}
                          >
                            <Text style={styles.chipText}>{pos.label}</Text>
                          </Pressable>
                        ))}

                        <Pressable
                          onPress={() =>
                            updateFrameSlot(selectedFrameField, {
                              hidden: !activeFrameSlot.hidden,
                            })
                          }
                          style={[
                            styles.chip,
                            {
                              minHeight: 29,
                              paddingHorizontal: 9,
                              borderColor: activeFrameSlot.hidden ? '#059669' : DELETE_COLOR,
                            },
                          ]}
                        >
                          <Icon
                            name={activeFrameSlot.hidden ? 'eye-outline' : 'eye-off-outline'}
                            size={13}
                            color={activeFrameSlot.hidden ? '#059669' : DELETE_COLOR}
                          />
                          <Text
                            style={[
                              styles.chipText,
                              { color: activeFrameSlot.hidden ? '#059669' : DELETE_COLOR },
                            ]}
                          >
                            {activeFrameSlot.hidden ? 'Show' : 'Hide'}
                          </Text>
                        </Pressable>
                      </View>

                      <Text style={styles.sectionLabel}>
                        Replace / Swap {FRAME_FIELD_LABELS[selectedFrameField]} Place With
                      </Text>
                      <View style={styles.chipRow}>
                        {FRAME_ALL_FIELDS.filter(k => k !== selectedFrameField).map(otherKey => (
                          <Pressable
                            key={`swap-${otherKey}`}
                            onPress={() => swapFrameFieldPlaces(selectedFrameField, otherKey)}
                            style={[styles.chip, { minHeight: 29, paddingHorizontal: 9 }]}
                          >
                            <Icon name="swap-horizontal-outline" size={13} color={PURPLE_COLOR} />
                            <Text style={styles.chipText}>
                              {FRAME_FIELD_LABELS[otherKey]}
                            </Text>
                          </Pressable>
                        ))}
                      </View>

                      <View style={styles.formatRow}>
                        <Pressable
                          style={styles.formatIconBtn}
                          onPress={() =>
                            updateFrameSlot(selectedFrameField, { x: activeFrameSlot.x - 2 })
                          }
                        >
                          <Icon name="chevron-back" size={15} color={colors.text} />
                        </Pressable>
                        <Pressable
                          style={styles.formatIconBtn}
                          onPress={() =>
                            updateFrameSlot(selectedFrameField, { x: activeFrameSlot.x + 2 })
                          }
                        >
                          <Icon name="chevron-forward" size={15} color={colors.text} />
                        </Pressable>
                        <Pressable
                          style={styles.formatIconBtn}
                          onPress={() =>
                            updateFrameSlot(selectedFrameField, { y: activeFrameSlot.y - 2 })
                          }
                        >
                          <Icon name="chevron-up" size={15} color={colors.text} />
                        </Pressable>
                        <Pressable
                          style={styles.formatIconBtn}
                          onPress={() =>
                            updateFrameSlot(selectedFrameField, { y: activeFrameSlot.y + 2 })
                          }
                        >
                          <Icon name="chevron-down" size={15} color={colors.text} />
                        </Pressable>

                        {selectedFrameField === 'logo' ? (
                          <View style={styles.stepperBox}>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() =>
                                updateFrameSlot('logo', {
                                  w: Math.max(10, activeFrameSlot.w - 3),
                                  h: Math.max(8, activeFrameSlot.h - 2.5),
                                })
                              }
                            >
                              <Icon name="remove" size={14} color={colors.text} />
                            </Pressable>
                            <Text style={styles.stepperValue}>
                              {Math.round(activeFrameSlot.w)}%
                            </Text>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() =>
                                updateFrameSlot('logo', {
                                  w: Math.min(48, activeFrameSlot.w + 3),
                                  h: Math.min(36, activeFrameSlot.h + 2.5),
                                })
                              }
                            >
                              <Icon name="add" size={14} color={colors.text} />
                            </Pressable>
                          </View>
                        ) : (
                          <View style={styles.stepperBox}>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() =>
                                updateFrameSlot(selectedFrameField, {
                                  fontSize: Math.max(1.5, activeFrameSlot.fontSize - 0.3),
                                })
                              }
                            >
                              <Icon name="remove" size={14} color={colors.text} />
                            </Pressable>
                            <Text style={styles.stepperValue}>
                              {activeFrameSlot.fontSize.toFixed(1)}
                            </Text>
                            <Pressable
                              style={styles.stepperBtn}
                              onPress={() =>
                                updateFrameSlot(selectedFrameField, {
                                  fontSize: Math.min(7, activeFrameSlot.fontSize + 0.3),
                                })
                              }
                            >
                              <Icon name="add" size={14} color={colors.text} />
                            </Pressable>
                          </View>
                        )}
                      </View>

                      {selectedFrameField !== 'logo' && (
                        <>
                          <TextInput
                            value={activeFrameFieldTextValue}
                            onChangeText={val =>
                              updateFrameFieldValue(selectedFrameField, val)
                            }
                            placeholder={`Enter ${FRAME_FIELD_LABELS[selectedFrameField]}`}
                            placeholderTextColor={colors.subText}
                            keyboardType={
                              selectedFrameField === 'phone'
                                ? 'phone-pad'
                                : selectedFrameField === 'email'
                                  ? 'email-address'
                                  : 'default'
                            }
                            autoCapitalize={
                              selectedFrameField === 'email' ? 'none' : 'sentences'
                            }
                            style={styles.frameInlineInput}
                          />

                          <View style={styles.chipRow}>
                            {(
                              [
                                { id: 'start', label: 'Align L' },
                                { id: 'middle', label: 'Align C' },
                                { id: 'end', label: 'Align R' },
                              ] as const
                            ).map(al => {
                              const active = activeFrameSlot.align === al.id;
                              return (
                                <Pressable
                                  key={al.id}
                                  onPress={() =>
                                    updateFrameSlot(selectedFrameField, { align: al.id })
                                  }
                                  style={[styles.chip, active && styles.chipActive, { minHeight: 28 }]}
                                >
                                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                    {al.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>

                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 8 }}
                          >
                            {TEXT_COLORS.slice(0, 14).map(c => {
                              const isSel =
                                activeFrameSlot.color.toUpperCase() === c.toUpperCase();
                              return (
                                <Pressable
                                  key={`fc-${c}`}
                                  onPress={() =>
                                    updateFrameSlot(selectedFrameField, { color: c })
                                  }
                                  style={[
                                    styles.colorSwatch,
                                    { backgroundColor: c },
                                    isSel && styles.colorSwatchSelected,
                                  ]}
                                >
                                  {isSel && (
                                    <Icon
                                      name="checkmark"
                                      size={14}
                                      color={
                                        c === '#FFFFFF' || c === '#F8FAFC' || c === '#CBD5E1'
                                          ? '#111827'
                                          : '#FFFFFF'
                                      }
                                    />
                                  )}
                                </Pressable>
                              );
                            })}
                          </ScrollView>
                        </>
                      )}
                    </>
                  )}
                </View>
              )}
            </View>
          )}

          {/* ================= IMAGE & FILTER PANEL ================= */}
          {activeTool === 'Image' && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="image-outline" size={17} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>Image & Filters</Text>
              </View>

              <View style={styles.chipRow}>
                <Pressable onPress={pickImage} style={styles.chip}>
                  <Icon name="images-outline" size={15} color={colors.text} />
                  <Text style={styles.chipText}>Gallery</Text>
                </Pressable>

                <Pressable onPress={captureFromCamera} style={styles.chip}>
                  <Icon name="camera-outline" size={15} color={colors.text} />
                  <Text style={styles.chipText}>Camera</Text>
                </Pressable>

                {!!posterImage && (
                  <>
                    <Pressable onPress={openCropModal} style={styles.chip}>
                      <Icon name="crop-outline" size={15} color={colors.text} />
                      <Text style={styles.chipText}>Crop</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setPhotoFit(f => (f === 'cover' ? 'contain' : 'cover'))}
                      style={styles.chip}
                    >
                      <Icon name="expand-outline" size={15} color={colors.text} />
                      <Text style={styles.chipText}>
                        Fit: {photoFit === 'cover' ? 'Fill' : 'Contain'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        pushHistory();
                        setPosterImage(null);
                      }}
                      style={[styles.chip, { borderColor: DELETE_COLOR }]}
                    >
                      <Icon name="trash-outline" size={15} color={DELETE_COLOR} />
                      <Text style={[styles.chipText, { color: DELETE_COLOR }]}>Remove</Text>
                    </Pressable>
                  </>
                )}
              </View>

              {!!posterImage && (
                <>
                  <Text style={styles.sectionLabel}>Photo Tone Filter</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {PHOTO_FILTERS.map(f => {
                      const active = photoFilter === f.id;
                      return (
                        <Pressable
                          key={f.id}
                          onPress={() => {
                            pushHistory();
                            setPhotoFilter(f.id);
                          }}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {f.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Text style={styles.sectionLabel}>Photo Opacity</Text>
                  <View style={styles.chipRow}>
                    {[1, 0.85, 0.65, 0.4].map(op => {
                      const active = photoOpacity === op;
                      return (
                        <Pressable
                          key={op}
                          onPress={() => setPhotoOpacity(op)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {Math.round(op * 100)}%
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}
            </View>
          )}

          {/* ================= AUDIO PANEL ================= */}
          {activeTool === 'Audio' && (
            <View>
              <AudioPanel
                currentAudio={audioTrack}
                isExporting={isExportingMedia || isSharing || !isScreenFocused}
                onSelectAudio={track => setAudioTrack(track)}
              />
            </View>
          )}

          {/* ================= POST CRAFT STUDIO ================= */}
          {activeTool === 'PostCraft' && (
            <View style={styles.controlPanel}>
              <View style={styles.controlHeader}>
                <Icon name="sparkles-outline" size={18} color={PURPLE_COLOR} />
                <Text style={styles.panelTitle}>Post Craft</Text>
              </View>

              <Text style={styles.sectionLabel}>Canvas Aspect Ratio</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {ASPECT_RATIOS.map(ar => {
                  const active = Math.abs(canvasAspect - ar.ratio) < 0.02;
                  return (
                    <Pressable
                      key={ar.label}
                      onPress={() => {
                        manualAspectRef.current = true;
                        setCanvasAspect(ar.ratio);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Icon name={ar.icon as any} size={14} color={active ? '#FFFFFF' : colors.text} />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{ar.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.sectionLabel}>Quick Caption Starters</Text>
              <View style={styles.chipRow}>
                {QUICK_CAPTIONS.map(caption => (
                  <Pressable
                    key={caption}
                    onPress={() =>
                      addText(caption, {
                        fontSize: 22,
                        fontWeight: '800',
                        textShadow: true,
                      })
                    }
                    style={styles.chip}
                  >
                    <Icon name="add-circle-outline" size={14} color={PURPLE_COLOR} />
                    <Text style={styles.chipText}>{caption}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Tool Bar */}
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="always"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolbarScroll}
        >
          {TOOLS.map(tool => {
            const active = activeTool === tool.key;
            return (
              <Pressable
                key={tool.key}
                onPress={() => changeTool(tool.key)}
                style={[styles.tool, active && styles.toolActive]}
              >
                <Icon
                  name={tool.icon as any}
                  size={21}
                  color={active ? '#FFFFFF' : colors.text}
                />
                <Text
                  numberOfLines={2}
                  style={[styles.toolLabel, active && styles.toolLabelActive]}
                >
                  {tool.label || tool.key}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ================= GALLERY-STYLE FINGER CROP MODAL ================= */}
      <Modal visible={showCropModal} animationType="slide" transparent={false}>
        <View style={styles.modalOverlay}>
          <View style={styles.cropHeader}>
            <Pressable onPress={() => setShowCropModal(false)} hitSlop={10}>
              <Icon name="close" size={24} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.cropHeaderTitle}>
              Crop{' '}
              {imageSize
                ? `${Math.round(cropRect.width * imageSize.w)} × ${Math.round(
                  cropRect.height * imageSize.h,
                )}`
                : ''}
            </Text>
            <Pressable
              onPress={() => setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 })}
              hitSlop={10}
            >
              <Text style={{ color: '#A78BFA', fontWeight: '800', fontSize: 13 }}>Reset</Text>
            </Pressable>
          </View>

          <View
            style={styles.cropContainer}
            onLayout={e => {
              const { width: sw, height: sh } = e.nativeEvent.layout;
              if (sw > 0 && sh > 0) setCropStageSize({ w: sw, h: sh });
            }}
          >
            {cropTargetImage && (
              <Image
                source={{ uri: cropTargetImage }}
                style={styles.cropImage}
                resizeMode="contain"
                onLoad={e => {
                  const src = e.nativeEvent?.source;
                  if (src?.width && src?.height) {
                    setImageSize({ w: src.width, h: src.height });
                  }
                }}
              />
            )}

            {imageSize && containRect.width > 0 && (
              <>
                <View
                  pointerEvents="none"
                  style={[
                    styles.cropDimMask,
                    {
                      left: containRect.left,
                      top: containRect.top,
                      width: containRect.width,
                      height: Math.max(0, cropBoxTop - containRect.top),
                    },
                  ]}
                />
                <View
                  pointerEvents="none"
                  style={[
                    styles.cropDimMask,
                    {
                      left: containRect.left,
                      top: cropBoxTop + cropBoxH,
                      width: containRect.width,
                      height: Math.max(
                        0,
                        containRect.top + containRect.height - (cropBoxTop + cropBoxH),
                      ),
                    },
                  ]}
                />
                <View
                  pointerEvents="none"
                  style={[
                    styles.cropDimMask,
                    {
                      left: containRect.left,
                      top: cropBoxTop,
                      width: Math.max(0, cropBoxLeft - containRect.left),
                      height: cropBoxH,
                    },
                  ]}
                />
                <View
                  pointerEvents="none"
                  style={[
                    styles.cropDimMask,
                    {
                      left: cropBoxLeft + cropBoxW,
                      top: cropBoxTop,
                      width: Math.max(
                        0,
                        containRect.left + containRect.width - (cropBoxLeft + cropBoxW),
                      ),
                      height: cropBoxH,
                    },
                  ]}
                />

                <View
                  style={[
                    styles.cropOverlay,
                    { left: cropBoxLeft, top: cropBoxTop, width: cropBoxW, height: cropBoxH },
                  ]}
                  {...cropMovePan.panHandlers}
                >
                  <View style={styles.cropGridH1} pointerEvents="none" />
                  <View style={styles.cropGridH2} pointerEvents="none" />
                  <View style={styles.cropGridV1} pointerEvents="none" />
                  <View style={styles.cropGridV2} pointerEvents="none" />
                </View>

                <View
                  {...cropTopPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    { left: cropBoxLeft + 22, top: cropBoxTop - 16, width: Math.max(24, cropBoxW - 44), height: 32 },
                  ]}
                >
                  <View style={styles.cropEdgePillH} />
                </View>

                <View
                  {...cropBottomPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    { left: cropBoxLeft + 22, top: cropBoxTop + cropBoxH - 16, width: Math.max(24, cropBoxW - 44), height: 32 },
                  ]}
                >
                  <View style={styles.cropEdgePillH} />
                </View>

                <View
                  {...cropLeftPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    { left: cropBoxLeft - 16, top: cropBoxTop + 22, width: 32, height: Math.max(24, cropBoxH - 44) },
                  ]}
                >
                  <View style={styles.cropEdgePillV} />
                </View>

                <View
                  {...cropRightPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    { left: cropBoxLeft + cropBoxW - 16, top: cropBoxTop + 22, width: 32, height: Math.max(24, cropBoxH - 44) },
                  ]}
                >
                  <View style={styles.cropEdgePillV} />
                </View>

                <View
                  {...cropTLPan.panHandlers}
                  style={[styles.cropCornerTouch, { left: cropBoxLeft - 14, top: cropBoxTop - 14 }]}
                >
                  <View style={styles.cropBracketTL} />
                </View>

                <View
                  {...cropTRPan.panHandlers}
                  style={[styles.cropCornerTouch, { left: cropBoxLeft + cropBoxW - 30, top: cropBoxTop - 14 }]}
                >
                  <View style={styles.cropBracketTR} />
                </View>

                <View
                  {...cropBLPan.panHandlers}
                  style={[styles.cropCornerTouch, { left: cropBoxLeft - 14, top: cropBoxTop + cropBoxH - 30 }]}
                >
                  <View style={styles.cropBracketBL} />
                </View>

                <View
                  {...cropBRPan.panHandlers}
                  style={[styles.cropCornerTouch, { left: cropBoxLeft + cropBoxW - 30, top: cropBoxTop + cropBoxH - 30 }]}
                >
                  <View style={styles.cropBracketBR} />
                </View>
              </>
            )}
          </View>

          <View style={styles.cropBottomBar}>
            <View style={styles.cropPresetRow}>
              <Pressable style={styles.cropPresetChip} onPress={() => applyCropAspectPreset(null)}>
                <Text style={styles.cropPresetText}>Free</Text>
              </Pressable>
              <Pressable style={styles.cropPresetChip} onPress={() => applyCropAspectPreset(1)}>
                <Text style={styles.cropPresetText}>1:1</Text>
              </Pressable>
              <Pressable style={styles.cropPresetChip} onPress={() => applyCropAspectPreset(0.8)}>
                <Text style={styles.cropPresetText}>4:5</Text>
              </Pressable>
              <Pressable style={styles.cropPresetChip} onPress={() => applyCropAspectPreset(16 / 9)}>
                <Text style={styles.cropPresetText}>16:9</Text>
              </Pressable>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() => setCropRect({ x: 0, y: 0, width: 1, height: 1 })}
              >
                <Text style={styles.cropPresetText}>Full</Text>
              </Pressable>
            </View>

            <View style={styles.cropActions}>
              <Pressable
                style={[styles.cropBtn, canvasStyles.cropCancelBtn]}
                onPress={() => setShowCropModal(false)}
                disabled={isCropping}
              >
                <Text style={styles.cropBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.cropBtn} onPress={applyCrop} disabled={isCropping}>
                {isCropping ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.cropBtnText}>Apply Crop</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= LAYERS MODAL ================= */}
      <Modal
        visible={showLayerModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowLayerModal(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetBox}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <Icon name="layers-outline" size={20} color={PURPLE_COLOR} />
                <Text style={styles.sheetTitle}>Layers</Text>
                <View style={styles.layerCountBadge}>
                  <Text style={styles.layerCountText}>{canvasLayers.length}</Text>
                </View>
              </View>

              <Pressable
                style={styles.sheetCloseBtn}
                onPress={() => setShowLayerModal(false)}
                hitSlop={10}
              >
                <Icon name="close" size={18} color={PURPLE_COLOR} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
            >
              {[...canvasLayers].reverse().map(layer => {
                const isSelected = layer.id === selectedLayerId;
                const isBg = layer.type === 'background';
                const canReorder = layer.type === 'text' || layer.type === 'sticker';
                return (
                  <Pressable
                    key={layer.id}
                    onPress={() => handleSelectLayer(layer.id)}
                    style={[
                      styles.layerCard,
                      isSelected && styles.layerCardSelected,
                      layer.isHidden && { opacity: 0.55 },
                    ]}
                  >
                    <View
                      style={[
                        styles.layerIconWrap,
                        isSelected && styles.layerIconWrapSelected,
                      ]}
                    >
                      <Icon
                        name={layer.icon as any}
                        size={17}
                        color={isSelected ? '#FFFFFF' : PURPLE_COLOR}
                      />
                    </View>

                    <View style={styles.layerInfo}>
                      <Text numberOfLines={1} style={styles.layerItemTitle}>
                        {layer.title}
                      </Text>
                      <Text style={styles.layerItemSub}>
                        {layer.type}
                        {layer.isLocked ? ' • Locked' : ''}
                        {layer.isHidden ? ' • Hidden' : ''}
                      </Text>
                    </View>

                    {!isBg && (
                      <View style={styles.layerActions}>
                        {canReorder && (
                          <>
                            <Pressable
                              style={styles.layerActionIconBtn}
                              onPress={() => handleMoveLayer(layer.id, 'up')}
                              hitSlop={4}
                            >
                              <Icon name="chevron-up" size={15} color="#374151" />
                            </Pressable>
                            <Pressable
                              style={styles.layerActionIconBtn}
                              onPress={() => handleMoveLayer(layer.id, 'down')}
                              hitSlop={4}
                            >
                              <Icon name="chevron-down" size={15} color="#374151" />
                            </Pressable>
                          </>
                        )}

                        <Pressable
                          style={styles.layerActionIconBtn}
                          onPress={() => handleToggleLayerVisibility(layer.id)}
                          hitSlop={4}
                        >
                          <Icon
                            name={layer.isHidden ? 'eye-off-outline' : 'eye-outline'}
                            size={15}
                            color={layer.isHidden ? '#9CA3AF' : PURPLE_COLOR}
                          />
                        </Pressable>

                        <Pressable
                          style={styles.layerActionIconBtn}
                          onPress={() => handleToggleLayerLock(layer.id)}
                          hitSlop={4}
                        >
                          <Icon
                            name={layer.isLocked ? 'lock-closed-outline' : 'lock-open-outline'}
                            size={15}
                            color={layer.isLocked ? '#D97706' : '#6B7280'}
                          />
                        </Pressable>

                        <Pressable
                          style={styles.layerActionIconBtn}
                          onPress={() => handleDeleteLayer(layer.id)}
                          hitSlop={4}
                        >
                          <Icon name="trash-outline" size={15} color={DELETE_COLOR} />
                        </Pressable>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ================= WATERMARK MODAL ================= */}
      <Modal
        visible={showWatermarkModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowWatermarkModal(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetBox}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <Icon name="color-fill-outline" size={20} color={PURPLE_COLOR} />
                <Text style={styles.sheetTitle}>Watermark</Text>
              </View>

              <Pressable
                style={styles.sheetCloseBtn}
                onPress={() => setShowWatermarkModal(false)}
                hitSlop={10}
              >
                <Icon name="close" size={18} color={PURPLE_COLOR} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
            >
              <View style={styles.wmToggleCard}>
                <Text style={styles.wmToggleLabel}>Enable Watermark</Text>
                <Switch
                  value={watermarkConfig.enabled}
                  onValueChange={val =>
                    setWatermarkConfig(prev => ({ ...prev, enabled: val }))
                  }
                  trackColor={{ false: '#CBD5E1', true: PURPLE_COLOR }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text style={styles.wmLightLabel}>Type</Text>
              <View style={styles.chipRow}>
                <Pressable
                  onPress={() => setWatermarkConfig(prev => ({ ...prev, type: 'text' }))}
                  style={[
                    styles.wmLightChip,
                    watermarkConfig.type === 'text' && styles.wmLightChipActive,
                  ]}
                >
                  <Icon
                    name="text-outline"
                    size={15}
                    color={watermarkConfig.type === 'text' ? '#FFFFFF' : '#1F2937'}
                  />
                  <Text
                    style={[
                      styles.wmLightChipText,
                      watermarkConfig.type === 'text' && styles.wmLightChipTextActive,
                    ]}
                  >
                    Text
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    setWatermarkConfig(prev => ({
                      ...prev,
                      type: 'image',
                      imageUri: prev.imageUri ?? logoUri,
                    }))
                  }
                  style={[
                    styles.wmLightChip,
                    watermarkConfig.type === 'image' && styles.wmLightChipActive,
                  ]}
                >
                  <Icon
                    name="image-outline"
                    size={15}
                    color={watermarkConfig.type === 'image' ? '#FFFFFF' : '#1F2937'}
                  />
                  <Text
                    style={[
                      styles.wmLightChipText,
                      watermarkConfig.type === 'image' && styles.wmLightChipTextActive,
                    ]}
                  >
                    Image / Logo
                  </Text>
                </Pressable>
              </View>

              {watermarkConfig.type === 'text' ? (
                <>
                  <Text style={styles.wmLightLabel}>Watermark Text</Text>
                  <TextInput
                    value={watermarkConfig.text}
                    onChangeText={val =>
                      setWatermarkConfig(prev => ({ ...prev, text: val }))
                    }
                    placeholder={business?.businessName || APP_NAME}
                    placeholderTextColor="#9CA3AF"
                    style={styles.wmTextInput}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.wmLightLabel}>Watermark Image</Text>
                  <View style={styles.chipRow}>
                    {logoUri && (
                      <Pressable
                        onPress={() =>
                          setWatermarkConfig(prev => ({ ...prev, imageUri: logoUri }))
                        }
                        style={[
                          styles.wmLightChip,
                          watermarkConfig.imageUri === logoUri && styles.wmLightChipActive,
                        ]}
                      >
                        <Icon
                          name="business-outline"
                          size={14}
                          color={watermarkConfig.imageUri === logoUri ? '#FFFFFF' : '#1F2937'}
                        />
                        <Text
                          style={[
                            styles.wmLightChipText,
                            watermarkConfig.imageUri === logoUri && styles.wmLightChipTextActive,
                          ]}
                        >
                          Business Logo
                        </Text>
                      </Pressable>
                    )}

                    <Pressable onPress={pickWatermarkImage} style={styles.wmLightChip}>
                      <Icon name="images-outline" size={14} color={PURPLE_COLOR} />
                      <Text style={styles.wmLightChipText}>Choose from Gallery</Text>
                    </Pressable>
                  </View>
                </>
              )}

              <View style={styles.wmToggleCard}>
                <Text style={styles.wmToggleLabel}>Repeat Across Canvas</Text>
                <Switch
                  value={watermarkConfig.isTiled}
                  onValueChange={val =>
                    setWatermarkConfig(prev => ({ ...prev, isTiled: val }))
                  }
                  trackColor={{ false: '#CBD5E1', true: PURPLE_COLOR }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {!watermarkConfig.isTiled && (
                <>
                  <Text style={styles.wmLightLabel}>Position</Text>
                  <View style={styles.chipRow}>
                    {WATERMARK_POSITIONS.map(pos => {
                      const active = watermarkConfig.position === pos.key;
                      return (
                        <Pressable
                          key={pos.key}
                          onPress={() =>
                            setWatermarkConfig(prev => ({ ...prev, position: pos.key }))
                          }
                          style={[styles.wmLightChip, active && styles.wmLightChipActive]}
                        >
                          <Text
                            style={[
                              styles.wmLightChipText,
                              active && styles.wmLightChipTextActive,
                            ]}
                          >
                            {pos.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}

              <Text style={styles.wmLightLabel}>Size & Rotation</Text>
              <View style={styles.formatRow}>
                <View
                  style={[
                    styles.stepperBox,
                    { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
                  ]}
                >
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setWatermarkConfig(prev => ({
                        ...prev,
                        fontSize: Math.max(10, (prev.fontSize ?? 18) - 2),
                      }))
                    }
                  >
                    <Icon name="remove" size={14} color="#1F2937" />
                  </Pressable>
                  <Text style={[styles.stepperValue, { color: '#1F2937' }]}>
                    {watermarkConfig.fontSize ?? 18}px
                  </Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setWatermarkConfig(prev => ({
                        ...prev,
                        fontSize: Math.min(44, (prev.fontSize ?? 18) + 2),
                      }))
                    }
                  >
                    <Icon name="add" size={14} color="#1F2937" />
                  </Pressable>
                </View>

                {[0, -18, -38, -45].map(deg => {
                  const active = (watermarkConfig.rotation ?? -38) === deg;
                  return (
                    <Pressable
                      key={deg}
                      onPress={() =>
                        setWatermarkConfig(prev => ({ ...prev, rotation: deg }))
                      }
                      style={[styles.wmLightChip, active && styles.wmLightChipActive]}
                    >
                      <Text
                        style={[styles.wmLightChipText, active && styles.wmLightChipTextActive]}
                      >
                        {deg}°
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {watermarkConfig.type === 'text' && (
                <>
                  <Text style={styles.wmLightLabel}>Color</Text>
                  <View style={styles.colorPaletteGrid}>
                    {WATERMARK_COLORS.map(c => {
                      const isSel =
                        (watermarkConfig.color ?? '#6B7280').toUpperCase() === c.toUpperCase();
                      return (
                        <Pressable
                          key={c}
                          onPress={() => setWatermarkConfig(prev => ({ ...prev, color: c }))}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: c, borderColor: '#CBD5E1' },
                            isSel && styles.colorSwatchSelected,
                          ]}
                        >
                          {isSel && (
                            <Icon
                              name="checkmark"
                              size={14}
                              color={c === '#FFFFFF' ? '#111827' : '#FFFFFF'}
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}

              <Text style={styles.wmLightLabel}>Opacity</Text>
              <View style={styles.chipRow}>
                {[0.15, 0.28, 0.45, 0.65, 0.9].map(op => {
                  const active = Math.abs((watermarkConfig.opacity ?? 0.28) - op) < 0.05;
                  return (
                    <Pressable
                      key={op}
                      onPress={() => setWatermarkConfig(prev => ({ ...prev, opacity: op }))}
                      style={[styles.wmLightChip, active && styles.wmLightChipActive]}
                    >
                      <Text
                        style={[styles.wmLightChipText, active && styles.wmLightChipTextActive]}
                      >
                        {Math.round(op * 100)}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <Pressable style={styles.wmDoneBtn} onPress={() => setShowWatermarkModal(false)}>
              <Text style={styles.wmDoneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Drafts Modal */}
      <DraftsListModal
        visible={showDraftsModal}
        drafts={allDrafts}
        currentDraftId={draftId}
        onClose={() => setShowDraftsModal(false)}
        onSelectDraft={loadDraftById}
        onDeleteDraft={deleteDraftById}
        onUpdateCurrentDraft={saveDraft}
        onSaveNewDraft={saveAsNewDraft}
      />

      {/* Subscription Upgrade Modal */}
      <SubscriptionModal
        visible={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        initialReason="limit_reached"
        onSubscribed={status => setIsSubscribedUser(Boolean(status?.isSubscribed))}
      />
    </View>
  );
}
