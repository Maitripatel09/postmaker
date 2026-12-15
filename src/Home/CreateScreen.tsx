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
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot from 'react-native-view-shot';
import Video from 'react-native-video';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import Share from 'react-native-share';
import ImageEditor from '@react-native-community/image-editor';
import { SvgUri } from 'react-native-svg';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { getUser } from '../api/auth';
import { getBusinesses, getActiveBusiness } from '../api/business';
import API from '../api/api';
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
  resolveSavedFrames,
  type BusinessFrame,
} from '../Profile/FramesScreen';
import { exportEditedVideo } from '../api/templates';
import { downloadRemoteMediaToCache } from '../utils/remoteMedia';
import { convertFrameToEditableElements } from './FrameTemplateElements';
import type { Business } from '../Profile/BusinessDetailsScreen';
import type { Template } from './templates';

import BackgroundScreen from './BackgroundScreen';
import StickerScreen from './StickerScreen';
import type { Sticker } from './Sticker';
import { getBackgroundById } from './backgrounds';

import LayerManagerModal, { type CanvasLayer } from './components/LayerManagerModal';
import WatermarkModal, {
  type WatermarkConfig,
  type WatermarkPosition,
} from './components/WatermarkModal';
import DraftsListModal from './components/DraftsListModal';
import AudioPanel, { type AudioTrack } from './components/AudioPanel';

// Type taken from the theme's own setMode signature
type ThemeModeValue = Parameters<ReturnType<typeof useTheme>['setMode']>[0];

const LIGHT_MODE = 'light' as unknown as ThemeModeValue;
const DARK_MODE = 'dark' as unknown as ThemeModeValue;

const APP_NAME = 'Digital Content';
const APP_DOWNLOAD_URL =
  'https://play.google.com/store/apps/details?id=YOUR.PACKAGE.NAME';

const buildShareMessage = () =>
  `Aa post ${APP_NAME} ma banavayo chhe. App download karo: ${APP_DOWNLOAD_URL}`;

const draftsKey = (uid: string) => `@digitalpost_drafts_v1_${uid}`;
const downloadsKey = (uid: string) => `@digitalpost_downloads_v1_${uid}`;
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
  if (!currentUserId) {
    currentUserId = (await AsyncStorage.getItem(CURRENT_USER_KEY)) ?? '';
  }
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
  fontWeight?: TextStyle['fontWeight'];
  fontStyle?: 'normal' | 'italic';
  textDecorationLine?: 'none' | 'underline';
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
  stickers: CanvasSticker[];
  logoConfig?: CanvasLogoConfig;
};

export type DraftState = {
  texts: CanvasText[];
  posterImage: string | null;
  background: string;
  backgroundId?: string | null;
  frameId: string | null;
  template: Record<string, any> | null;
  watermarkOn?: boolean;
  watermarkUri?: string | null;
  watermarkConfig?: WatermarkConfig;
  stickers?: CanvasSticker[];
  logoConfig?: CanvasLogoConfig;
  audioTrack?: AudioTrack | null;
  framesList?: PostFrameInstance[];
  currentFrameIndex?: number;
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
};

export const makeId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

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
  '#111827',
  '#7C3AED',
  '#2563EB',
  '#DC2626',
  '#059669',
  '#D97706',
  '#EC4899',
  '#FF5733',
  '#33FF57',
];

const LIGHT_BACKGROUND = '#FFFFFF';
const DARK_BACKGROUND = '#111827';
const DEFAULT_BACKGROUND = LIGHT_BACKGROUND;
const PURPLE_COLOR = '#7C3AED';
const DELETE_COLOR = '#DC2626';
const CANVAS_ASPECT = 0.8;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const templateTexts = (): CanvasText[] => {
  return [];
};

const toFileUri = (uri: string) =>
  uri.startsWith('file://') ? uri : `file://${uri}`;

const toImageSource = (uri: string) => {
  if (/^(https?:|file:|data:)/.test(uri)) return uri;
  const base = (API.defaults.baseURL ?? '').replace(/\/api\/?$/, '');
  return `${base}${uri.startsWith('/') ? '' : '/'}${uri}`;
};

// ===================== GLASS EFFECT (IMPORTANT) =====================
// Template hamesha clear rahe. Background par soft glass effect.
const GLASS_OPACITY = 0.93; // template almost fully clear
const GLASS_BLUR = 0; // NO blur on template
const GLASS_TINT = 'rgba(255,255,255,0.10)'; // very light glass tint
const BACKGROUND_OVERLAY = 'rgba(0,0,0,0.15)'; // soft dark on background image
// ====================================================================

// ===================== WATERMARK (CENTER STAMP) =====================
// Stamp-style watermark centered on the post. Change these to tune it.
// Note: the size is set in canvasStyles.watermark (60% of the post width and height).
const WATERMARK_OPACITY = 0.3;
const WATERMARK_ROTATION = '-18deg';
// ====================================================================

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
  watermarkWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermark: {
    width: '60%',
    height: '60%',
    opacity: WATERMARK_OPACITY,
    transform: [{ rotate: WATERMARK_ROTATION }],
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
    minHeight: 42,
    textAlignVertical: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 5,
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
  cropMoveCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cropHandleTopLeft: { top: -10, left: -10 },
  cropHandleTopRight: { top: -10, right: -10 },
  cropHandleBottomLeft: { bottom: -10, left: -10 },
  cropHandleBottomRight: { bottom: -10, right: -10 },
  cropCancelBtn: { backgroundColor: '#374151' },
  cropMoveIcon: { color: 'rgba(255,255,255,0.5)' },
});

type DraggableTextProps = {
  item: CanvasText;
  width: number;
  height: number;
  isSelected: boolean;
  autoFocus: boolean;
  placeholderColor: string;
  onFocus: () => void;
  onChange: (value: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onDelete?: (id: string) => void;
  onResize?: (id: string, deltaSize: number) => void;
};

function DraggableText({
  item,
  width,
  height,
  isSelected,
  autoFocus,
  placeholderColor,
  onFocus,
  onChange,
  onMove,
  onDelete,
  onResize,
}: DraggableTextProps) {
  const [boxH, setBoxH] = useState(44);
  const [boxW, setBoxW] = useState(
    Math.min(width * 0.9, Math.max(80, (item.value?.length || 1) * (item.fontSize ?? 20) * 0.7 + 30))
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
    onMove,
  });

  latest.current = {
    item,
    width,
    height,
    boxH,
    boxW,
    onFocus,
    onMove,
  };

  const origin = useRef({ x: 0, y: 0 });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.item.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.item.isLocked &&
          (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
        onPanResponderGrant: () => {
          const current = latest.current;
          origin.current = {
            x: current.item.x * current.width,
            y: current.item.y * current.height,
          };
          current.onFocus();
        },
        onPanResponderMove: (_, gesture) => {
          const current = latest.current;

          const maxX = Math.max(0, current.width - current.boxW);
          const px = clamp(
            origin.current.x + gesture.dx,
            0,
            maxX,
          );

          const maxY = Math.max(0, current.height - current.boxH);
          const py = clamp(
            origin.current.y + gesture.dy,
            0,
            maxY,
          );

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

  return (
    <View
      onLayout={event => {
        const layoutW = event.nativeEvent.layout.width;
        const layoutH = event.nativeEvent.layout.height;
        if (layoutW > 0 && Math.abs(layoutW - boxW) > 4) {
          setBoxW(Math.min(width * 0.95, layoutW));
        }
        if (layoutH > 0 && Math.abs(layoutH - boxH) > 4) {
          setBoxH(layoutH);
        }
      }}
      style={[
        canvasStyles.textWrap,
        {
          left,
          top,
          maxWidth: width * 0.95,
          minWidth: 50,
          borderWidth: isSelected ? 1.5 : 0,
          borderColor: '#7C3AED',
          borderStyle: 'dashed',
          borderRadius: 6,
          padding: 2,
          transform: [{ rotate: `${item.rotation ?? 0}deg` }],
          opacity: item.opacity ?? 1,
        },
      ]}
    >
      <View {...pan.panHandlers} style={canvasStyles.textInner}>
        <TextInput
          ref={inputRef}
          value={item.value}
          onChangeText={onChange}
          onFocus={onFocus}
          autoFocus={autoFocus}
          multiline
          placeholder=" "
          placeholderTextColor={placeholderColor}
          editable={!item.isLocked}
          style={[
            canvasStyles.canvasText,
            {
              color: item.color || '#1E293B',
              fontSize: item.fontSize ?? 22,
              fontWeight: item.fontWeight ?? '800',
              fontStyle: item.fontStyle ?? 'normal',
              textDecorationLine: item.textDecorationLine ?? 'none',
              backgroundColor: item.backgroundColor ?? 'transparent',
              textAlign: item.align ?? 'center',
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
            borderRadius: 10,
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          hitSlop={8}
        >
          <Icon name="close" size={12} color="#FFFFFF" />
        </TouchableOpacity>
      )}
      {isSelected && !item.isLocked && onResize && (
        <View
          style={{
            position: 'absolute',
            bottom: -10,
            right: -10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
            zIndex: 1000,
          }}
        >
          <TouchableOpacity
            onPress={() => onResize(item.id, -2)}
            style={{
              backgroundColor: '#7C3AED',
              borderRadius: 10,
              width: 20,
              height: 20,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            hitSlop={8}
          >
            <Icon name="remove" size={12} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onResize(item.id, 2)}
            style={{
              backgroundColor: '#7C3AED',
              borderRadius: 10,
              width: 20,
              height: 20,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            hitSlop={8}
          >
            <Icon name="add" size={12} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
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
  onMove,
  onDelete,
}: {
  item: CanvasSticker;
  width: number;
  height: number;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (id: string, x: number, y: number) => void;
  onDelete: (id: string) => void;
}) {
  const latest = useRef({ item, width, height, onSelect, onMove });
  latest.current = { item, width, height, onSelect, onMove };
  const origin = useRef({ x: 0, y: 0 });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.item.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.item.isLocked &&
          (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
        onPanResponderGrant: () => {
          const cur = latest.current;
          origin.current = {
            x: cur.item.x * cur.width,
            y: cur.item.y * cur.height,
          };
          cur.onSelect();
        },
        onPanResponderMove: (_, gesture) => {
          const cur = latest.current;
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
        borderWidth: isSelected ? 1.5 : 0,
        borderColor: '#7C3AED',
        borderStyle: 'dashed',
        borderRadius: 8,
        transform: [{ rotate: `${item.rotation ?? 0}deg` }],
      }}
    >
      {item.url ? (
        item.url.endsWith('.svg') || item.url.includes('.svg') || item.url.includes('api.iconify.design') ? (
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
  onMove,
  onDelete,
}: {
  config: CanvasLogoConfig;
  width: number;
  height: number;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onDelete: () => void;
}) {
  const latest = useRef({ config, width, height, onSelect, onMove });
  latest.current = { config, width, height, onSelect, onMove };
  const origin = useRef({ x: 0, y: 0 });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.config.isLocked,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latest.current.config.isLocked &&
          (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
        onPanResponderGrant: () => {
          const cur = latest.current;
          origin.current = {
            x: cur.config.x * cur.width,
            y: cur.config.y * cur.height,
          };
          cur.onSelect();
        },
        onPanResponderMove: (_, gesture) => {
          const cur = latest.current;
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
        borderColor: '#7C3AED',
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
      paddingTop: top + 7,
      paddingHorizontal: 10,
      paddingBottom: 11,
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
      minWidth: 40,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    topIconText: {
      fontSize: 9,
      color: c.text,
      fontWeight: '700',
      marginTop: 2,
    },
    headerActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      height: 36,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
    },
    headerActionText: {
      fontSize: 10,
      fontWeight: '700',
      color: c.text,
    },
    topButton: {
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    draftButton: { backgroundColor: PURPLE_COLOR },
    downloadButton: { backgroundColor: PURPLE_COLOR },
    topButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },

    keyboardArea: { flex: 1, minHeight: 0 },
    editorScroll: { flex: 1 },
    editorContent: { flexGrow: 1, padding: 12, paddingBottom: 40, gap: 14 },

    canvasArea: {
      flex: 1,
      backgroundColor: c.iconBg,
      borderRadius: 20,
      padding: 10,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 300,
      borderWidth: 1,
      borderColor: c.border,
      position: 'relative',
      overflow: 'hidden',
    },
    poster: {
      overflow: 'hidden',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.text,
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.16,
      shadowRadius: 10,
      elevation: 5,
    },

    canvasDoneBtn: {
      position: 'absolute',
      right: 15,
      backgroundColor: PURPLE_COLOR,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 20,
      zIndex: 1000,
      elevation: 20,
    },
    canvasDoneText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    canvasSizeSliderContainer: {
      position: 'absolute',
      left: 15,
      top: '20%',
      height: 120,
      width: 30,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 90,
    },
    canvasSliderTrack: {
      width: 3,
      height: '100%',
      backgroundColor: c.border,
      borderRadius: 2,
      position: 'relative',
    },
    canvasSliderThumb: {
      position: 'absolute',
      left: -8,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: c.card,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
      marginBottom: -10,
    },
    canvasToolbar: {
      position: 'absolute',
      bottom: 15,
      left: 10,
      right: 10,
      height: 54,
      backgroundColor: c.card,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingHorizontal: 8,
      zIndex: 100,
      borderWidth: 1,
      borderColor: c.border,
    },
    canvasToolBtn: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 8,
      flex: 1,
    },
    canvasToolText: {
      color: c.text,
      fontSize: 16,
      fontWeight: '600',
    },
    canvasColorPickerOverlay: {
      position: 'absolute',
      left: 20,
      right: 20,
      bottom: 75,
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 16,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 12,
      zIndex: 110,
      borderWidth: 1,
      borderColor: c.border,
    },
    canvasColorCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    canvasColorCircleActive: {
      borderColor: '#FFFFFF',
      transform: [{ scale: 1.15 }],
    },
    canvasSwapColor: {
      backgroundColor: '#FFFFFF',
    },

    controlPanel: {
      backgroundColor: c.iconBg,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      gap: 12,
      shadowColor: c.text,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 9,
      elevation: 2,
    },
    controlHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingBottom: 9,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    panelTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '900',
      flex: 1,
    },
    smallText: { color: c.subText, fontSize: 11, lineHeight: 18 },
    chipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap',
    },
    chip: {
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
      borderRadius: 13,
      paddingHorizontal: 12,
      minHeight: 39,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    chipText: { color: c.text, fontSize: 10, fontWeight: '800' },

    toolbar: {
      paddingTop: 10,
      paddingBottom: Math.max(bottom, 8),
      paddingHorizontal: 8,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.screen,
      shadowColor: c.text,
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 8,
    },
    toolbarScroll: {
      gap: 6,
      alignItems: 'center',
      paddingHorizontal: 2,
    },
    tool: {
      width: 64,
      minHeight: 64,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 16,
      gap: 3,
      borderWidth: 1,
      borderColor: c.border,
    },
    toolActive: { backgroundColor: c.accent, borderColor: c.accent },
    toolLabel: { color: c.text, fontSize: 10, fontWeight: '800', textAlign: 'center' },
    toolLabelActive: { color: '#FFFFFF' },

    frameToolbarContainer: {
      backgroundColor: c.iconBg,
      borderRadius: 16,
      padding: 10,
      gap: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    frameToolbarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexWrap: 'wrap',
    },
    frameActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      height: 32,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.screen,
    },
    frameActionBtnActive: {
      backgroundColor: PURPLE_COLOR,
      borderColor: PURPLE_COLOR,
    },
    frameActionBtnDisabled: {
      opacity: 0.6,
    },
    frameActionText: {
      fontSize: 9,
      fontWeight: '700',
      color: c.text,
    },
    frameActionTextActive: {
      color: '#FFFFFF',
    },
    addMoreFramesBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      height: 32,
      borderRadius: 8,
      backgroundColor: PURPLE_COLOR,
    },
    addMoreFramesText: {
      fontSize: 9,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    frameThumbScroll: {
      gap: 8,
      paddingVertical: 2,
    },
    frameThumbItem: {
      width: 60,
      height: 80,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 0,
      position: 'relative',
      backgroundColor: '#FFFFFF',
    },
    frameThumbActive: {
      borderWidth: 2,
      borderColor: c.accent,
    },
    frameThumbPlaceholder: {
      flex: 1,
      backgroundColor: c.screen,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 8,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: '#000000',
      justifyContent: 'center',
      alignItems: 'center',
    },
    cropContainer: {
      width: '100%',
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cropImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'contain',
    },
    cropOverlay: {
      position: 'absolute',
      borderWidth: 2,
      borderColor: '#FFFFFF',
      backgroundColor: 'rgba(255,255,255,0.1)',
    },
    cropHandle: {
      position: 'absolute',
      width: 20,
      height: 20,
      backgroundColor: '#FFFFFF',
      borderRadius: 10,
      borderWidth: 2,
      borderColor: PURPLE_COLOR,
    },
    cropActions: {
      position: 'absolute',
      bottom: 40,
      flexDirection: 'row',
      gap: 20,
    },
    cropBtn: {
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 25,
      backgroundColor: PURPLE_COLOR,
    },
    cropBtnText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
    },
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

  const [showFrames, setShowFrames] = useState(false);
  const [showBackgroundScreen, setShowBackgroundScreen] = useState(false);
  const [showStickerScreen, setShowStickerScreen] = useState(false);

  const [showCropModal, setShowCropModal] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(
    null,
  );

  const styles = useMemo(
    () => makeStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  const shot = useRef<any>(null);
  const overlayShot = useRef<any>(null);
  const [isExportingMedia, setIsExportingMedia] = useState(false);
  const mounted = useRef(false);
  const ignoreFocusRef = useRef(false);

  const restored = initialDraft?.state;

  const [draftId, setDraftId] = useState(() => initialDraft?.id ?? makeId());

  const [currentTemplate, setCurrentTemplate] = useState<Template | undefined>(
    () =>
      restored
        ? ((restored.template ?? undefined) as Template | undefined)
        : template,
  );

  const [frame, setFrame] = useState<BusinessFrame | null>(
    () => BUSINESS_FRAMES.find(f => f.id === restored?.frameId) ?? null,
  );

  const [savedFrames, setSavedFrames] = useState<BusinessFrame[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [frameRefreshKey, setFrameRefreshKey] = useState(0);

  const [watermarkOn, setWatermarkOn] = useState<boolean>(
    restored?.watermarkOn ?? false,
  );
  const [customLogoUri, setCustomLogoUri] = useState<string | null>(
    restored?.watermarkUri ?? null,
  );

  // New modal & feature states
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
    color: restored?.watermarkConfig?.color ?? '#FFFFFF',
    opacity: restored?.watermarkConfig?.opacity ?? 0.4,
    position: (restored?.watermarkConfig?.position as WatermarkPosition) ?? 'center',
    rotation: restored?.watermarkConfig?.rotation ?? -30,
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
    enabled: !!(restored?.watermarkUri || business?.logo),
    uri: restored?.watermarkUri ?? (business?.logo ? toImageSource(business.logo) : null),
    x: 0.05,
    y: 0.05,
    size: 60,
    opacity: 1,
    rotation: 0,
    isLocked: false,
    isHidden: false,
  }));
  const [isLogoSelected, setIsLogoSelected] = useState(false);

  // Multi-frame support
  const [framesList, setFramesList] = useState<PostFrameInstance[]>([
    {
      id: makeId(),
      name: 'Frame 1',
      texts: restored?.texts ?? templateTexts(),
      posterImage: restored?.posterImage ?? null,
      background: restored?.background ?? DEFAULT_BACKGROUND,
      backgroundId: restored?.backgroundId ?? null,
      frameId: restored?.frameId ?? null,
      stickers: restored?.stickers ?? [],
      logoConfig: undefined,
    },
  ]);
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);

  const [allDrafts, setAllDrafts] = useState<Draft[]>([]);

  const initialTool: ToolKey =
    type === 'video' ? 'Audio' : type === 'i2v' ? 'Image' : 'Frame';

  const [activeTool, setActiveTool] = useState<ToolKey>(initialTool);

  const [texts, setTexts] = useState<CanvasText[]>(
    () => restored?.texts ?? templateTexts(),
  );

  const [activeTextId, setActiveTextId] = useState<string | null>(null);
  const [focusTextId, setFocusTextId] = useState<string | null>(null);

  const [isTextEditing, setIsTextEditing] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const [posterImage, setPosterImage] = useState<string | null>(
    restored?.posterImage ?? null,
  );

  const [background, setBackground] = useState(
    restored?.background ?? DEFAULT_BACKGROUND,
  );

  const [backgroundId, setBackgroundId] = useState<string | null>(
    restored?.backgroundId ?? null,
  );
  const [backgroundCustomSource, setBackgroundCustomSource] = useState<any>(null);
  const backgroundImage = backgroundCustomSource ?? getBackgroundById(backgroundId)?.source ?? null;

  // Glass effect only when background image is selected
  const glassOn = backgroundImage != null;

  const [draftSaved, setDraftSaved] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const activeText = texts.find(item => item.id === activeTextId) ?? null;

  const [cropRect, setCropRect] = useState({
    x: 0.1,
    y: 0.1,
    width: 0.8,
    height: 0.8,
  });

  const businessLogo = business?.logo ? toImageSource(business.logo) : null;
  const logoUri = customLogoUri ?? businessLogo;

  const templateImage = (currentTemplate as any)?.background;

  const getTemplateUri = (): string | null => {
    if (!templateImage) return null;
    if (typeof templateImage === 'string') return templateImage;
    if (typeof templateImage === 'number') return null;
    if (typeof templateImage === 'object' && templateImage.uri) {
      return templateImage.uri;
    }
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
      (w, h) => setImageSize({ w, h }),
      () => setImageSize(null),
    );
  }, [cropTargetImage]);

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
        const id = String(u?._id ?? u?.id ?? '');
        if (active) setUserId(id);
        await setCurrentUserId(id);
      })
      .catch(err => console.warn('user load failed', err));

    return () => {
      active = false;
    };
  }, []);

  const containRect = useMemo(() => {
    if (!imageSize) return { left: 0, top: 0, width, height };
    const scale = Math.min(width / imageSize.w, height / imageSize.h);
    const dispW = imageSize.w * scale;
    const dispH = imageSize.h * scale;
    return {
      left: (width - dispW) / 2,
      top: (height - dispH) / 2,
      width: dispW,
      height: dispH,
    };
  }, [imageSize, width, height]);

  const openCropModal = () => {
    if (!cropTargetImage) {
      Alert.alert('No image', 'Pehla image / template select karo.');
      return;
    }

    let cropW = 0.8;
    let cropH = 0.8;
    const imgAspect = imageSize ? imageSize.w / imageSize.h : 1;

    if (imgAspect > CANVAS_ASPECT) {
      cropW = (CANVAS_ASPECT / imgAspect) * 0.9;
      cropH = 0.9;
    } else {
      cropW = 0.9;
      cropH = (imgAspect / CANVAS_ASPECT) * 0.9;
    }

    const cropX = (1 - cropW) / 2;
    const cropY = (1 - cropH) / 2;

    setCropRect({ x: cropX, y: cropY, width: cropW, height: cropH });
    setShowCropModal(true);
  };

  const loadSavedFrames = useCallback(async () => {
    try {
      const frames = await resolveSavedFrames();
      setSavedFrames(frames);
      setFrame(current =>
        current ? frames.find(f => f.id === current.id) ?? null : current,
      );
    } catch {
      setSavedFrames(BUSINESS_FRAMES);
    }
  }, []);

  const loadBusiness = useCallback(async () => {
    if (!userId) {
      setBusiness(null);
      return;
    }
    try {
      const [list, active] = await Promise.all([
        getBusinesses(userId),
        getActiveBusiness(userId),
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
      loadSavedFrames();
      loadBusiness();
      getSubscriptionStatus()
        .then(status => setIsSubscribedUser(Boolean(status?.isSubscribed)))
        .catch(() => { });
    }, [loadSavedFrames, loadBusiness]),
  );

  const templateKey = template
    ? String((template as any).id ?? JSON.stringify(template))
    : '';

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }

    setCurrentTemplate(template);
    setTexts(templateTexts());
    setActiveTextId(null);
    setFocusTextId(null);
    setIsTextEditing(false);
    setPosterImage(null);
    setBackground(DEFAULT_BACKGROUND);
    setBackgroundId(null);
    setFrame(null);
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
    currentTemplate,
    watermarkOn,
    customLogoUri,
  ]);

  const isDarkCanvas = background === DARK_BACKGROUND;
  const placeholderColor = isDarkCanvas ? '#D1D5DB' : '#9AA4B2';

  const posterWidth = Math.min(width - 30, 470);
  const posterHeight = posterWidth / CANVAS_ASPECT;

  const goBack = () => {
    if (onBack) onBack();
    else if (navigation.canGoBack()) navigation.goBack();
  };

  const selectFrame = (item: BusinessFrame | null) => {
    setFrame(item);

    // When user selects a business frame, convert all its predesigned elements
    // (logo, company name, heading, phone, email, website, address, ribbons)
    // into individual draggable, editable canvas layers instead of a flat uneditable frame.
    if (item) {
      const converted = convertFrameToEditableElements(item, business);
      if (converted.logoConfig) {
        setLogoConfig(converted.logoConfig);
      }
      setTexts(prev => {
        // Remove prior frame elements to prevent duplication
        const nonFrameTexts = prev.filter(t => !t.id.startsWith('frame-'));
        return [...nonFrameTexts, ...converted.texts];
      });
    } else {
      // Remove frame texts when removing frame
      setTexts(prev => prev.filter(t => !t.id.startsWith('frame-')));
    }
  };

  const addText = (initialValue = '') => {
    const id = makeId();

    setTexts(items => [
      ...items,
      {
        id,
        value: initialValue,
        x: (1 - TEXT_BOX_WIDTH) / 2,
        y: clamp(0.5 - 28 / Math.max(1, posterHeight), 0, 1),
        fontSize: 22,
        color: isDarkCanvas ? '#FFFFFF' : '#1E293B',
        fontWeight: '800',
        align: 'center',
      },
    ]);

    setActiveTextId(id);
    setFocusTextId(id);
    setActiveTool('Text');
    setIsTextEditing(true);
    setShowColorPicker(false);
  };

  const updateText = (id: string, value: string) => {
    setTexts(items =>
      items.map(item => (item.id === id ? { ...item, value } : item)),
    );
  };

  const updateActiveText = (changes: Partial<CanvasText>) => {
    if (!activeTextId) return;

    setTexts(items =>
      items.map(item =>
        item.id === activeTextId ? { ...item, ...changes } : item,
      ),
    );
  };

  const deleteActiveText = () => {
    if (!activeTextId) return;
    setTexts(items => items.filter(item => item.id !== activeTextId));
    setActiveTextId(null);
    setFocusTextId(null);
    setIsTextEditing(false);
    setShowColorPicker(false);
    Keyboard.dismiss();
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
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel) return;
      if (result.errorCode) return;

      const uri = result.assets?.[0]?.uri;
      if (uri) {
        setPosterImage(uri);
      }
    } catch { }
  };

  const captureFromCamera = async () => {
    const hasPerm = await requestCameraPermission();
    if (!hasPerm) return;

    try {
      const result = await launchCamera({
        mediaType: 'photo',
        cameraType: 'back',
        saveToPhotos: false,
      });

      if (result.didCancel) return;
      if (result.errorCode) return;

      const uri = result.assets?.[0]?.uri;
      if (uri) {
        setPosterImage(uri);
      }
    } catch { }
  };

  const pickLogo = async () => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel || result.errorCode) return;

      const uri = result.assets?.[0]?.uri;
      if (uri) {
        setCustomLogoUri(uri);
        setWatermarkOn(true);
      }
    } catch { }
  };



  const applyCrop = async () => {
    if (!cropTargetImage || !imageSize) return;
    setIsCropping(true);

    try {
      const cropData = {
        offset: {
          x: Math.round(cropRect.x * imageSize.w),
          y: Math.round(cropRect.y * imageSize.h),
        },
        size: {
          width: Math.round(cropRect.width * imageSize.w),
          height: Math.round(cropRect.height * imageSize.h),
        },
      };

      const croppedImage = await ImageEditor.cropImage(
        cropTargetImage,
        cropData,
      );

      setPosterImage(croppedImage.uri);
      setCurrentTemplate(undefined);

      setShowCropModal(false);
      setCropRect({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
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
      setIsTextEditing(false);
      setShowColorPicker(false);
      await new Promise<void>(resolve => setTimeout(resolve, 200));
      const uri = await shot.current?.capture?.();
      return uri ? toFileUri(uri) : null;
    } catch (error) {
      console.warn('capture failed', error);
      return null;
    }
  };

  const buildState = (): DraftState => ({
    texts,
    posterImage,
    background,
    backgroundId,
    frameId: frame?.id ?? null,
    template: (currentTemplate as Record<string, any>) ?? null,
    watermarkOn: watermarkConfig.enabled,
    watermarkUri: watermarkConfig.imageUri ?? customLogoUri,
    watermarkConfig,
    audioTrack,
    stickers,
    framesList,
    currentFrameIndex: activeFrameIndex,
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

  const saveDraft = async () => {
    const now = Date.now();
    try {
      await saveDraftRecord({
        id: draftId,
        title: titleFromTexts(texts),
        createdAt: initialDraft?.createdAt ?? now,
        updatedAt: now,
        state: buildState(),
      });
      setDraftSaved(true);
      Alert.alert('Draft Saved', 'Tamarun draft safaltapurvak save thai gayu che.');
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Draft save nathi thai sakyu.');
    }
  };

  const saveAsNewDraft = async () => {
    const newId = makeId();
    const now = Date.now();
    try {
      await saveDraftRecord({
        id: newId,
        title: titleFromTexts(texts),
        createdAt: now,
        updatedAt: now,
        state: buildState(),
      });
      setDraftId(newId);
      setDraftSaved(true);
      Alert.alert('New Draft Saved', 'Navu draft safaltapurvak create thayu che.');
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Navu draft save nathi thai sakyu.');
    }
  };

  const loadDraftById = async (d: Draft) => {
    try {
      const s = d.state;
      setDraftId(d.id);
      setTexts(s.texts ?? []);
      setPosterImage(s.posterImage ?? null);
      setBackground(s.background ?? DEFAULT_BACKGROUND);
      setBackgroundId(s.backgroundId ?? null);
      setCurrentTemplate(s.template as any);
      setFrame(BUSINESS_FRAMES.find(f => f.id === s.frameId) ?? null);
      if (s.watermarkConfig) {
        setWatermarkConfig(s.watermarkConfig);
      } else {
        setWatermarkConfig(prev => ({
          ...prev,
          enabled: !!s.watermarkOn,
          imageUri: s.watermarkUri ?? null,
        }));
      }
      if (s.audioTrack) setAudioTrack(s.audioTrack);
      if (s.stickers) setStickers(s.stickers);
      if (s.framesList && s.framesList.length > 0) {
        setFramesList(s.framesList);
        setActiveFrameIndex(s.currentFrameIndex ?? 0);
      }
      setShowDraftsModal(false);
      Alert.alert('Draft Loaded', `"${d.title}" load thai gayu.`);
    } catch {
      Alert.alert('Error', 'Draft load karvama samasya aavi.');
    }
  };

  const deleteDraftById = async (id: string) => {
    try {
      await deleteDraft(id);
      loadAllDrafts();
    } catch {
      Alert.alert('Error', 'Draft delete nathi thai sakyu.');
    }
  };

  // Convert elements into unified CanvasLayer[]
  const canvasLayers: CanvasLayer[] = useMemo(() => {
    const layers: CanvasLayer[] = [];

    // Background layer
    layers.push({
      id: 'layer-background',
      title: backgroundId ? 'Background Pattern' : 'Canvas Background',
      type: 'background',
      icon: 'image-outline',
      isHidden: false,
      isLocked: true,
      zIndex: 0,
    });

    // Poster Image layer
    if (posterImage || templateImage) {
      layers.push({
        id: 'layer-image',
        title: posterImage ? 'User Image' : 'Template Image',
        type: 'image',
        icon: 'image',
        isHidden: false,
        isLocked: false,
        zIndex: 1,
      });
    }

    // Frame layer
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

    // Texts
    texts.forEach((t, i) => {
      layers.push({
        id: t.id,
        title: t.value?.trim() ? `Text: ${t.value.substring(0, 15)}...` : `Text Layer ${i + 1}`,
        type: 'text',
        icon: 'text-outline',
        isHidden: !!t.isHidden,
        isLocked: !!t.isLocked,
        zIndex: 10 + i,
      });
    });

    // Stickers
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

    // Logo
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

    // Watermark
    if (watermarkConfig.enabled) {
      layers.push({
        id: 'layer-watermark',
        title: watermarkConfig.text ? `Watermark (${watermarkConfig.text})` : 'Watermark Logo',
        type: 'watermark',
        icon: 'color-fill-outline',
        isHidden: false,
        isLocked: false,
        zIndex: 60,
      });
    }

    return layers;
  }, [backgroundId, posterImage, templateImage, frame, texts, stickers, logoConfig, watermarkConfig]);

  const handleMoveLayer = (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
    const isText = texts.some(t => t.id === id);
    if (isText) {
      const idx = texts.findIndex(t => t.id === id);
      if (idx === -1) return;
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
      const copy = [...stickers];
      const item = copy.splice(idx, 1)[0];
      if (direction === 'top') copy.push(item);
      else if (direction === 'bottom') copy.unshift(item);
      else if (direction === 'up' && idx < copy.length) copy.splice(idx + 1, 0, item);
      else if (direction === 'down' && idx > 0) copy.splice(idx - 1, 0, item);
      else copy.splice(idx, 0, item);
      setStickers(copy);
      return;
    }
  };

  const handleToggleLayerVisibility = (layerId: string) => {
    if (layerId === 'layer-logo') {
      setLogoConfig(l => ({ ...l, isHidden: !l.isHidden }));
      return;
    }
    if (layerId === 'layer-frame') {
      setFrame(f => (f ? null : (BUSINESS_FRAMES[0] ?? null)));
      return;
    }
    if (layerId === 'layer-watermark') {
      setWatermarkConfig(w => ({ ...w, enabled: !w.enabled }));
      return;
    }
    setTexts(items =>
      items.map(t => (t.id === layerId ? { ...t, isHidden: !t.isHidden } : t)),
    );
    setStickers(items =>
      items.map(s => (s.id === layerId ? { ...s, isHidden: !s.isHidden } : s)),
    );
  };

  const handleToggleLayerLock = (layerId: string) => {
    if (layerId === 'layer-logo') {
      setLogoConfig(l => ({ ...l, isLocked: !l.isLocked }));
      return;
    }
    setTexts(items =>
      items.map(t => (t.id === layerId ? { ...t, isLocked: !t.isLocked } : t)),
    );
    setStickers(items =>
      items.map(s => (s.id === layerId ? { ...s, isLocked: !s.isLocked } : s)),
    );
  };

  const handleDeleteLayer = (layerId: string) => {
    if (layerId === 'layer-image') {
      setPosterImage(null);
      return;
    }
    if (layerId === 'layer-frame') {
      setFrame(null);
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
      setFocusTextId(layerId);
      setActiveTool('Text');
      setIsTextEditing(true);
      setShowLayerModal(false);
      return;
    }
    const isStk = stickers.some(s => s.id === layerId);
    if (isStk) {
      setActiveStickerId(layerId);
      setActiveTool('Stickers');
      setShowLayerModal(false);
      return;
    }
    if (layerId === 'layer-logo') {
      setIsLogoSelected(true);
      setShowLayerModal(false);
      return;
    }
    if (layerId === 'layer-watermark') {
      setShowLayerModal(false);
      setShowWatermarkModal(true);
      return;
    }
  };

  // Multi-frame helpers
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
            stickers,
            logoConfig,
          }
          : inst,
      ),
    );
  };

  const switchFrame = (targetIdx: number) => {
    if (targetIdx === activeFrameIndex || targetIdx < 0 || targetIdx >= framesList.length) return;
    syncCurrentFrameToInstance();
    const target = framesList[targetIdx];
    setActiveFrameIndex(targetIdx);
    setTexts(target.texts ?? []);
    setPosterImage(target.posterImage ?? null);
    setBackground(target.background ?? DEFAULT_BACKGROUND);
    setBackgroundId(target.backgroundId ?? null);
    setFrame(BUSINESS_FRAMES.find(f => f.id === target.frameId) ?? null);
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
    setFramesList(filtered);
    setActiveFrameIndex(newIdx);
    const target = filtered[newIdx];
    setTexts(target.texts ?? []);
    setPosterImage(target.posterImage ?? null);
    setBackground(target.background ?? DEFAULT_BACKGROUND);
    setBackgroundId(target.backgroundId ?? null);
    setFrame(BUSINESS_FRAMES.find(f => f.id === target.frameId) ?? null);
    setStickers(target.stickers ?? []);
  };

  const isVideoCanvas = Boolean(
    currentTemplate?.mediaType === 'video' &&
    currentTemplate?.mediaUrl &&
    !posterImage,
  );

  const exportCompositedVideoToCache = async (): Promise<string | null> => {
    if (!currentTemplate?.mediaUrl) return null;
    Keyboard.dismiss();
    setIsTextEditing(false);
    setShowColorPicker(false);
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

    const remoteMp4Url = await exportEditedVideo(
      currentTemplate.mediaUrl,
      overlayBase64,
    );
    return downloadRemoteMediaToCache(
      remoteMp4Url,
      `digitalpost-video-${Date.now()}.mp4`,
    );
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
      Alert.alert('Permission Denied', 'Storage permission is required to save posts to your gallery.');
      return;
    }

    setIsExportingMedia(true);
    try {
      if (isVideoCanvas && currentTemplate?.mediaUrl) {
        const localVideoUri = await exportCompositedVideoToCache();
        if (!localVideoUri) {
          Alert.alert('Video export failed', 'Could not prepare video for download.');
          return;
        }
        const savedVideo: any = await CameraRoll.saveAsset(localVideoUri, {
          type: 'video',
          album: 'DigitalPost',
        });
        const savedVideoUri: string =
          savedVideo?.node?.image?.uri ?? localVideoUri;

        await addDownload({
          id: makeId(),
          title: titleFromTexts(texts) || currentTemplate.title || 'Video Post',
          createdAt: Date.now(),
          uri: savedVideoUri,
        });
        await recordImageDownload();

        Alert.alert(
          'Video Saved! 🎬',
          'Edited video saved to gallery successfully.',
          [
            { text: 'OK' },
            { text: 'Share Now', onPress: () => sharePost() },
          ],
        );
        return;
      }

      const uri = await capturePoster();
      if (!uri) {
        Alert.alert('Download failed', 'Post capture nathi thayo.');
        return;
      }

      const saved: any = await CameraRoll.saveAsset(uri, {
        type: 'photo',
        album: 'DigitalPost',
      });

      const savedUri: string = saved?.node?.image?.uri ?? uri;

      await addDownload({
        id: makeId(),
        title: titleFromTexts(texts),
        createdAt: Date.now(),
        uri: savedUri,
      });

      // Increment download counter for subscription usage tracking
      await recordImageDownload();

      Alert.alert(
        'Success! 🎉',
        'Post saved to gallery successfully.',
        [
          { text: 'OK' },
          {
            text: 'Share Now',
            onPress: () => sharePost(),
          },
        ],
      );
    } catch (error) {
      console.warn('save failed', error);
      Alert.alert('Download failed', 'Gallery ma save nathi thayu.');
    } finally {
      setIsExportingMedia(false);
    }
  };

  const sharePost = async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      if (isVideoCanvas && currentTemplate?.mediaUrl) {
        const localVideoUri = await exportCompositedVideoToCache();
        if (!localVideoUri) {
          Alert.alert('Share failed', 'Video prepare nathi thayo.');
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
        Alert.alert('Share failed', 'Post capture nathi thayo.');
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
      Alert.alert('Share failed', 'Share thayu nahi. Fari try karo.');
    } finally {
      setIsSharing(false);
    }
  };

  const changeTool = (key: ToolKey) => {
    if (key !== 'Text') {
      Keyboard.dismiss();
      setIsTextEditing(false);
      setShowColorPicker(false);
      setFocusTextId(null);
    }

    if (key === 'Frame') {
      setActiveTool('Frame');
      loadSavedFrames();
      return;
    }

    if (key === 'Text') {
      setActiveTool('Text');
      if (activeText) {
        setFocusTextId(activeText.id);
        setIsTextEditing(true);
        setShowColorPicker(false);
      } else {
        addText();
      }
      return;
    }

    if (key === 'Image') {
      setActiveTool('Image');
      pickImage();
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
      // TODO: Post Craft functionality - next step
      return;
    }

    setActiveTool(key);
  };

  const handleLightFrame = () => {
    setBackgroundId(null);
    setBackground(LIGHT_BACKGROUND);
    setMode(LIGHT_MODE);
  };

  const handleDarkFrame = () => {
    setBackgroundId(null);
    setBackground(DARK_BACKGROUND);
    setMode(DARK_MODE);
  };

  const handleRefreshFrame = async () => {
    await Promise.all([loadSavedFrames(), loadBusiness()]);
    setFrameRefreshKey(k => k + 1);
  };

  const handleDoneEditing = () => {
    ignoreFocusRef.current = true;
    Keyboard.dismiss();
    setIsTextEditing(false);
    setShowColorPicker(false);
    setFocusTextId(null);

    setTexts(items => items.filter(item => item.value.trim() !== ''));

    setTimeout(() => {
      ignoreFocusRef.current = false;
    }, 400);
  };

  const handleTextFocus = (id: string) => {
    if (ignoreFocusRef.current) return;
    setActiveTextId(id);
    setActiveTool('Text');
    setIsTextEditing(true);
    setShowColorPicker(false);
  };

  const cropPan = useRef({ x: 0, y: 0 }).current;

  const cropPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          cropPan.x = cropRect.x;
          cropPan.y = cropRect.y;
        },
        onPanResponderMove: (_, gesture) => {
          const newX = clamp(
            cropPan.x + gesture.dx / containRect.width,
            0,
            1 - cropRect.width,
          );
          const newY = clamp(
            cropPan.y + gesture.dy / containRect.height,
            0,
            1 - cropRect.height,
          );

          setCropRect(prev => ({
            ...prev,
            x: newX,
            y: newY,
          }));
        },
      }),
    [
      cropPan,
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      containRect.width,
      containRect.height,
    ],
  );

  const swapColor = activeText?.color === '#FFFFFF' ? '#000000' : '#FFFFFF';
  const swapIconColor = activeText?.color === '#FFFFFF' ? '#FFFFFF' : '#000000';

  const isLightActive = !backgroundId && background === LIGHT_BACKGROUND;
  const isDarkActive = !backgroundId && background === DARK_BACKGROUND;

  if (showFrames) {
    return (
      <FramesScreen
        onBack={() => {
          setShowFrames(false);
          loadSavedFrames();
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
            isLocked: false,
            isHidden: false,
          };
          setStickers(prev => [...prev, newSticker]);
          setActiveStickerId(newSticker.id);
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      {!isTextEditing && (
        <View style={styles.topbar}>
          <View style={styles.topActions}>
            <Pressable style={styles.topIcon} onPress={goBack}>
              <Icon name="chevron-back" size={20} color={colors.text} />
              <Text style={styles.topIconText}>Back</Text>
            </Pressable>

            <View style={styles.spacer} />

            <Pressable
              style={styles.headerActionBtn}
              onPress={() => setShowLayerModal(true)}
            >
              <Icon name="layers-outline" size={15} color={colors.text} />
              <Text style={styles.headerActionText}>Layer</Text>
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
                size={15}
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
              <Icon name="save-outline" size={14} color="#FFFFFF" />
              <Text style={styles.topButtonText}>
                {draftSaved ? 'Saved' : 'Draft'}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.topButton, styles.downloadButton]}
              onPress={savePost}
              disabled={isExportingMedia}
            >
              {isExportingMedia ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Icon name="download-outline" size={14} color="#FFFFFF" />
              )}
              <Text style={styles.topButtonText}>
                {isExportingMedia
                  ? 'Exporting...'
                  : isVideoCanvas
                    ? 'Export Video'
                    : 'Download'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          style={styles.editorScroll}
          contentContainerStyle={styles.editorContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.canvasArea}>
            <ViewShot
              ref={shot}
              options={{ format: 'png', quality: 1, result: 'tmpfile' }}
              style={[
                styles.poster,
                {
                  width: posterWidth,
                  height: posterHeight,
                  backgroundColor: background,
                },
              ]}
            >
              {/* 1. Background Image + soft overlay */}
              {backgroundImage != null && (
                <>
                  <Image
                    source={backgroundImage}
                    style={canvasStyles.fillImage}
                    resizeMode="cover"
                  />
                  <View
                    style={[
                      canvasStyles.fill,
                      { backgroundColor: BACKGROUND_OVERLAY },
                    ]}
                  />
                </>
              )}

              {/* 2. User poster image */}
              {posterImage && (
                <Image
                  source={{ uri: posterImage }}
                  style={canvasStyles.fillImage}
                  resizeMode="cover"
                />
              )}

              {/* 3. Template - Image or Live Video */}
              {templateImage != null && (
                <View style={canvasStyles.fill} pointerEvents="none">
                  <Image
                    source={
                      typeof templateImage === 'string'
                        ? { uri: templateImage }
                        : templateImage
                    }
                    style={[
                      canvasStyles.fillImage,
                      glassOn && canvasStyles.templateImageGlassOn,
                    ]}
                    blurRadius={GLASS_BLUR} // always 0
                    resizeMode="cover"
                  />

                  {isVideoCanvas && currentTemplate?.mediaUrl && (
                    <Video
                      source={{ uri: currentTemplate.mediaUrl }}
                      style={canvasStyles.fillImage}
                      resizeMode="cover"
                      repeat
                      muted={Boolean(audioTrack)}
                    />
                  )}

                  {/* very light glass tint only when background image exists */}
                  {glassOn && (
                    <View
                      style={[
                        canvasStyles.fill,
                        { backgroundColor: GLASS_TINT },
                      ]}
                    />
                  )}
                </View>
              )}

              {/* 4..9. Editable Overlay Layer (Captured transparently for Video Export & together for Image Export) */}
              <ViewShot
                ref={overlayShot}
                options={{ format: 'png', quality: 1, result: 'base64' }}
                style={canvasStyles.fill}
              >
                {/* 4. Artistic Photo Frame Cutout / Decorative Frame */}
                {frame && (
                  <View style={canvasStyles.fill} pointerEvents="none">
                    {frame.artisticLayout ? (
                      <ArtisticFrameCanvas
                        frame={frame}
                        posterUri={posterImage || templateUri}
                      />
                    ) : (
                      <View style={canvasStyles.fill}>
                        <View
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: 8,
                            backgroundColor: frame.accent || '#EA580C',
                          }}
                        />
                        <View
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            height: 12,
                            backgroundColor: frame.secondary || frame.accent || '#EA580C',
                          }}
                        />
                      </View>
                    )}
                  </View>
                )}

                {/* 5. Watermark */}
                {watermarkConfig.enabled && (
                  <View
                    style={[
                      canvasStyles.fill,
                      {
                        justifyContent:
                          watermarkConfig.position.includes('top')
                            ? 'flex-start'
                            : watermarkConfig.position.includes('bottom')
                              ? 'flex-end'
                              : 'center',
                        alignItems:
                          watermarkConfig.position.includes('left')
                            ? 'flex-start'
                            : watermarkConfig.position.includes('right')
                              ? 'flex-end'
                              : 'center',
                        padding: 16,
                      },
                    ]}
                    pointerEvents="none"
                  >
                    {watermarkConfig.isTiled ? (
                      <View
                        style={[
                          canvasStyles.fill,
                          {
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            justifyContent: 'space-around',
                            alignContent: 'space-around',
                            opacity: watermarkConfig.opacity ?? 0.35,
                            transform: [
                              { rotate: `${watermarkConfig.rotation ?? -30}deg` },
                            ],
                          },
                        ]}
                      >
                        {Array.from({ length: 9 }).map((_, i) => (
                          <View key={i} style={{ padding: 12 }}>
                            {watermarkConfig.imageUri ? (
                              <Image
                                source={{ uri: watermarkConfig.imageUri }}
                                style={{ width: 44, height: 44 }}
                                resizeMode="contain"
                              />
                            ) : (
                              <Text
                                style={{
                                  color: watermarkConfig.color ?? '#FFFFFF',
                                  fontSize: watermarkConfig.fontSize ?? 16,
                                  fontWeight: '700',
                                }}
                              >
                                {watermarkConfig.text || APP_NAME}
                              </Text>
                            )}
                          </View>
                        ))}
                      </View>
                    ) : watermarkConfig.imageUri ? (
                      <Image
                        source={{ uri: watermarkConfig.imageUri }}
                        style={{
                          width: 70,
                          height: 70,
                          opacity: watermarkConfig.opacity ?? 0.5,
                          transform: [
                            { rotate: `${watermarkConfig.rotation ?? 0}deg` },
                          ],
                        }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Text
                        style={{
                          color: watermarkConfig.color ?? '#FFFFFF',
                          fontSize: watermarkConfig.fontSize ?? 18,
                          fontWeight: '800',
                          opacity: watermarkConfig.opacity ?? 0.4,
                          transform: [
                            { rotate: `${watermarkConfig.rotation ?? 0}deg` },
                          ],
                        }}
                      >
                        {watermarkConfig.text || APP_NAME}
                      </Text>
                    )}
                  </View>
                )}

                {/* 6. Brand Logo */}
                {logoConfig.enabled && logoConfig.uri && (
                  <DraggableLogo
                    config={logoConfig}
                    width={posterWidth}
                    height={posterHeight}
                    isSelected={isLogoSelected}
                    onSelect={() => setIsLogoSelected(true)}
                    onMove={(x, y) => setLogoConfig(prev => ({ ...prev, x, y }))}
                    onDelete={() => setLogoConfig(prev => ({ ...prev, enabled: false }))}
                  />
                )}

                {/* 7. Canvas Stickers */}
                {stickers.map(st => (
                  <DraggableSticker
                    key={st.id}
                    item={st}
                    width={posterWidth}
                    height={posterHeight}
                    isSelected={st.id === activeStickerId}
                    onSelect={() => setActiveStickerId(st.id)}
                    onMove={(id, x, y) =>
                      setStickers(items =>
                        items.map(s => (s.id === id ? { ...s, x, y } : s)),
                      )
                    }
                    onDelete={id =>
                      setStickers(items => items.filter(s => s.id !== id))
                    }
                  />
                ))}

                {/* 8. Texts */}
                <View style={canvasStyles.fill} pointerEvents="box-none">
                  {texts.map(item => (
                    <DraggableText
                      key={item.id}
                      item={item}
                      width={posterWidth}
                      height={posterHeight}
                      isSelected={item.id === activeTextId}
                      autoFocus={item.id === focusTextId}
                      placeholderColor={placeholderColor}
                      onFocus={() => handleTextFocus(item.id)}
                      onChange={value => updateText(item.id, value)}
                      onMove={moveText}
                      onDelete={deleteActiveText}
                      onResize={(id, delta) => {
                        const cur = texts.find(t => t.id === id);
                        if (cur) {
                          const newSize = Math.max(8, Math.min(72, (cur.fontSize ?? 22) + delta));
                          updateActiveText({ fontSize: newSize });
                        }
                      }}
                    />
                  ))}
                </View>

                {!isSubscribedUser && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      right: 10,
                      bottom: 10,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: 'rgba(17, 24, 39, 0.55)',
                    }}
                  >
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 10,
                        fontWeight: '700',
                        letterSpacing: 0.4,
                      }}
                    >
                      Digital Content
                    </Text>
                  </View>
                )}
              </ViewShot>
            </ViewShot>

            {isTextEditing && (
              <>
                <View style={styles.canvasSizeSliderContainer}>
                  <View style={styles.canvasSliderTrack}>
                    <View
                      style={[
                        styles.canvasSliderThumb,
                        {
                          bottom: `${Math.min(
                            100,
                            Math.max(
                              0,
                              (((activeText?.fontSize ?? 22) - 10) / 62) * 100,
                            ),
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.canvasToolbar}>
                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={() =>
                      updateActiveText({
                        fontWeight:
                          activeText?.fontWeight === '800' ? '400' : '800',
                      })
                    }
                  >
                    <Text style={styles.canvasToolText}>Aa</Text>
                  </Pressable>

                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={() => {
                      const curSize = activeText?.fontSize ?? 22;
                      updateActiveText({ fontSize: Math.max(8, curSize - 2) });
                    }}
                  >
                    <Icon name="remove-circle-outline" size={24} color={colors.text} />
                  </Pressable>

                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={() => {
                      const curSize = activeText?.fontSize ?? 22;
                      updateActiveText({ fontSize: Math.min(72, curSize + 2) });
                    }}
                  >
                    <Icon name="add-circle-outline" size={24} color={colors.text} />
                  </Pressable>

                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={() => setShowColorPicker(!showColorPicker)}
                  >
                    <Icon name="color-palette" size={24} color={colors.text} />
                  </Pressable>

                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={() => {
                      const current = activeText?.align || 'center';
                      const next =
                        current === 'left'
                          ? 'center'
                          : current === 'center'
                            ? 'right'
                            : 'left';
                      updateActiveText({ align: next });
                    }}
                  >
                    <Icon
                      name={
                        activeText?.align === 'left'
                          ? 'reorder-three-outline'
                          : activeText?.align === 'right'
                            ? 'reorder-two-outline'
                            : 'menu-outline'
                      }
                      size={24}
                      color={colors.text}
                    />
                  </Pressable>

                  <Pressable
                    style={styles.canvasToolBtn}
                    onPress={deleteActiveText}
                  >
                    <Icon name="trash-outline" size={24} color={DELETE_COLOR} />
                  </Pressable>
                </View>

                {showColorPicker && (
                  <View style={styles.canvasColorPickerOverlay}>
                    {TEXT_COLORS.map(color => (
                      <Pressable
                        key={color}
                        onPress={() => updateActiveText({ color })}
                        style={[
                          styles.canvasColorCircle,
                          { backgroundColor: color },
                          activeText?.color === color &&
                          styles.canvasColorCircleActive,
                        ]}
                      />
                    ))}
                    <Pressable
                      onPress={() => updateActiveText({ color: swapColor })}
                      style={[
                        styles.canvasColorCircle,
                        styles.canvasSwapColor,
                        { backgroundColor: swapColor },
                      ]}
                    >
                      <Icon
                        name="swap-horizontal"
                        size={16}
                        color={swapIconColor}
                      />
                    </Pressable>
                  </View>
                )}
              </>
            )}
          </View>

          {!isTextEditing && (
            <>
              {/* Multi-Frame Switcher Bar */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  backgroundColor: colors.iconBg,
                  borderRadius: 12,
                  marginBottom: 10,
                  gap: 8,
                }}
              >
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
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
                          backgroundColor: isFActive ? '#7C3AED' : colors.card,
                          borderWidth: 1,
                          borderColor: isFActive ? '#7C3AED' : colors.border,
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
                          {fItem.name || `Frame ${fIdx + 1}`}
                        </Text>
                        {framesList.length > 1 && isFActive && (
                          <TouchableOpacity
                            onPress={removeCurrentFrame}
                            hitSlop={8}
                          >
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
                      borderColor: '#7C3AED',
                      gap: 4,
                    }}
                  >
                    <Icon name="add" size={13} color="#7C3AED" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#7C3AED' }}>
                      Add Frame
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

              <View style={styles.frameToolbarContainer}>
                <View style={styles.frameToolbarRow}>
                  <Pressable
                    style={[
                      styles.frameActionBtn,
                      isLightActive && styles.frameActionBtnActive,
                    ]}
                    onPress={handleLightFrame}
                  >
                    <Icon
                      name="sunny-outline"
                      size={12}
                      color={isLightActive ? '#FFFFFF' : colors.text}
                    />
                    <Text
                      style={[
                        styles.frameActionText,
                        isLightActive && styles.frameActionTextActive,
                      ]}
                    >
                      LIGHT FRAME
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.frameActionBtn,
                      isDarkActive && styles.frameActionBtnActive,
                    ]}
                    onPress={handleDarkFrame}
                  >
                    <Icon
                      name="moon-outline"
                      size={12}
                      color={isDarkActive ? '#FFFFFF' : colors.text}
                    />
                    <Text
                      style={[
                        styles.frameActionText,
                        isDarkActive && styles.frameActionTextActive,
                      ]}
                    >
                      DARK FRAME
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.frameActionBtn}
                    onPress={handleRefreshFrame}
                  >
                    <Icon name="refresh-outline" size={12} color={colors.text} />
                    <Text style={styles.frameActionText}>REFRESH FRAME</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.frameActionBtn,
                      isSharing && styles.frameActionBtnDisabled,
                    ]}
                    onPress={sharePost}
                    disabled={isSharing}
                  >
                    {isSharing ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <Icon
                        name="share-social-outline"
                        size={12}
                        color={colors.text}
                      />
                    )}
                    <Text style={styles.frameActionText}>SHARE</Text>
                  </Pressable>

                  <Pressable
                    style={styles.frameActionBtn}
                    onPress={() => selectFrame(null)}
                  >
                    <Icon
                      name="close-circle-outline"
                      size={12}
                      color={colors.text}
                    />
                    <Text style={styles.frameActionText}>REMOVE FRAME</Text>
                  </Pressable>

                  <Pressable style={styles.frameActionBtn} onPress={pickLogo}>
                    <Icon
                      name="business-outline"
                      size={12}
                      color={colors.text}
                    />
                    <Text style={styles.frameActionText}>LOGO</Text>
                  </Pressable>

                  <Pressable
                    style={styles.addMoreFramesBtn}
                    onPress={() => setShowFrames(true)}
                  >
                    <Icon name="add" size={12} color="#FFFFFF" />
                    <Text style={styles.addMoreFramesText}>
                      ADD MORE FRAMES
                    </Text>
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.frameThumbScroll}
                >
                  <Pressable onPress={() => selectFrame(null)}>
                    <View
                      style={[
                        styles.frameThumbItem,
                        !frame && styles.frameThumbActive,
                      ]}
                    >
                      <View style={styles.frameThumbPlaceholder}>
                        <Icon
                          name="ban-outline"
                          size={20}
                          color={colors.subText}
                        />
                      </View>
                    </View>
                  </Pressable>

                  {savedFrames.map(item => {
                    const selected = frame?.id === item.id;
                    return (
                      <Pressable
                        key={`${item.id}-${frameRefreshKey}`}
                        onPress={() => selectFrame(item)}
                      >
                        <View
                          style={[
                            styles.frameThumbItem,
                            selected && styles.frameThumbActive,
                          ]}
                        >
                          {posterImage ? (
                            <Image
                              source={{ uri: posterImage }}
                              style={canvasStyles.absoluteFill}
                              resizeMode="contain"
                            />
                          ) : (
                            <View style={canvasStyles.absoluteFillWhite} />
                          )}

                          <FrameThumbnail
                            frame={item}
                            business={business}
                            height={80}
                            transparent
                            posterUri={posterImage || templateUri}
                          />
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {activeTool === 'Image' && (
                <View style={styles.controlPanel}>
                  <View style={styles.controlHeader}>
                    <Icon
                      name="image-outline"
                      size={17}
                      color={colors.accent}
                    />
                    <Text style={styles.panelTitle}>Image</Text>
                  </View>

                  <Text style={styles.smallText}>
                    {posterImage
                      ? 'An image is added. Choosing another image will replace it.'
                      : 'Choose an image from your gallery.'}
                  </Text>

                  <View style={styles.chipRow}>
                    <Pressable onPress={pickImage} style={styles.chip}>
                      <Icon
                        name="images-outline"
                        size={15}
                        color={colors.text}
                      />
                      <Text style={styles.chipText}>Gallery</Text>
                    </Pressable>

                    <Pressable onPress={captureFromCamera} style={styles.chip}>
                      <Icon
                        name="camera-outline"
                        size={15}
                        color={colors.text}
                      />
                      <Text style={styles.chipText}>Camera</Text>
                    </Pressable>

                    {!!posterImage && (
                      <Pressable
                        onPress={() => setPosterImage(null)}
                        style={styles.chip}
                      >
                        <Icon
                          name="trash-outline"
                          size={15}
                          color={colors.text}
                        />
                        <Text style={styles.chipText}>Remove image</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )}

              {activeTool === 'Audio' && (
                <View style={{ marginTop: 12 }}>
                  <AudioPanel
                    currentAudio={audioTrack}
                    onSelectAudio={track => setAudioTrack(track)}
                  />
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {isTextEditing && (
        <Pressable
          style={[styles.canvasDoneBtn, { top: insets.top + 8 }]}
          hitSlop={12}
          onPress={handleDoneEditing}
        >
          <Text style={styles.canvasDoneText}>Done</Text>
        </Pressable>
      )}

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
                  size={22}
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

      <Modal visible={showCropModal} animationType="slide" transparent={false}>
        <View style={styles.modalOverlay}>
          <View style={styles.cropContainer}>
            {cropTargetImage && (
              <Image
                source={{ uri: cropTargetImage }}
                style={styles.cropImage}
                resizeMode="contain"
              />
            )}

            {imageSize && (
              <View
                style={[
                  styles.cropOverlay,
                  {
                    left: containRect.left + cropRect.x * containRect.width,
                    top: containRect.top + cropRect.y * containRect.height,
                    width: cropRect.width * containRect.width,
                    height: cropRect.height * containRect.height,
                  },
                ]}
                {...cropPanResponder.panHandlers}
              >
                <View style={canvasStyles.cropMoveCenter}>
                  <Icon
                    name="move"
                    size={24}
                    color={canvasStyles.cropMoveIcon.color}
                  />
                </View>

                <View
                  style={[styles.cropHandle, canvasStyles.cropHandleTopLeft]}
                />
                <View
                  style={[styles.cropHandle, canvasStyles.cropHandleTopRight]}
                />
                <View
                  style={[
                    styles.cropHandle,
                    canvasStyles.cropHandleBottomLeft,
                  ]}
                />
                <View
                  style={[
                    styles.cropHandle,
                    canvasStyles.cropHandleBottomRight,
                  ]}
                />
              </View>
            )}
          </View>

          <View style={styles.cropActions}>
            <Pressable
              style={[styles.cropBtn, canvasStyles.cropCancelBtn]}
              onPress={() => setShowCropModal(false)}
              disabled={isCropping}
            >
              <Text style={styles.cropBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.cropBtn}
              onPress={applyCrop}
              disabled={isCropping}
            >
              {isCropping ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.cropBtnText}>Save Crop</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Layer Management Modal */}
      <LayerManagerModal
        visible={showLayerModal}
        layers={canvasLayers}
        selectedLayerId={activeTextId || activeStickerId || (isLogoSelected ? 'layer-logo' : null)}
        onClose={() => setShowLayerModal(false)}
        onSelectLayer={handleSelectLayer}
        onToggleHide={handleToggleLayerVisibility}
        onToggleLock={handleToggleLayerLock}
        onDeleteLayer={handleDeleteLayer}
        onMoveLayer={handleMoveLayer}
      />

      {/* Watermark Editor Modal */}
      <WatermarkModal
        visible={showWatermarkModal}
        config={watermarkConfig}
        onClose={() => setShowWatermarkModal(false)}
        onChangeConfig={cfg => setWatermarkConfig(prev => ({ ...prev, ...cfg }))}
        defaultLogoUri={logoUri}
      />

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