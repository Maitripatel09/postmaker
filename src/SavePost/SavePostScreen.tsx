import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/ionicons';
import { useTheme } from '../theme/ThemeContext';

import API, { tokenStorage } from '../api/api';
import { getUser } from '../api/auth';
import { getBusinesses, getActiveBusiness } from '../api/business';
import type { Business } from '../Profile/BusinessDetailsScreen';
import CreateScreen, {
  getDownloads,
  getDrafts,
  deleteDownload,
  deleteDraft,
  addDownload,
  saveDraftRecord,
  setCurrentUserId,
  loadCurrentUserId,
  type Draft,
} from '../Home/CreateScreen';
import { getBackgroundById } from '../Home/backgrounds';
import {
  ArtisticFrameCanvas,
  BUSINESS_FRAMES,
  loadCustomFramesForCurrentUser,
  SAVED_FOOTER_META_KEY,
  type BusinessFrame,
  type FooterMeta,
} from '../Profile/FramesScreen';

const THUMB_SIZE = 74;
const DEFAULT_CANVAS_WIDTH = 340;
const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

export interface SavedPostItem {
  id: string;
  title?: string;
  imageUri?: string;
  createdAt?: string;
  data?: Record<string, any>;
}

type TabKey = 'saved' | 'drafts';

function isValidUid(value: string | null | undefined): value is string {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return (
    normalized.length > 0 &&
    normalized !== 'guest' &&
    normalized !== 'null' &&
    normalized !== 'undefined'
  );
}

function isColorString(val: any): boolean {
  if (typeof val !== 'string') return false;
  const s = val.trim();
  return (
    s.startsWith('#') ||
    s.startsWith('rgb(') ||
    s.startsWith('rgba(') ||
    s === 'transparent'
  );
}

function isLocalPhoneUri(uri: any): boolean {
  if (typeof uri !== 'string') return false;
  const clean = uri.trim().toLowerCase();
  return (
    clean.startsWith('file:') ||
    clean.startsWith('content:') ||
    clean.startsWith('ph:') ||
    clean.startsWith('assets-library:') ||
    /^\/(data|storage|var|private|mnt|sdcard)\//.test(clean)
  );
}

function getApiOrigin(): string {
  const base = String(API.defaults.baseURL ?? '').trim();
  return base.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
}

function toResolvableUri(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (/^(https?:|file:|data:|content:|ph:|assets-library:)/.test(clean)) {
    return clean;
  }
  if (/^\/(data|storage|var|Users|private|mnt|sdcard)\//.test(clean)) {
    return `file://${clean}`;
  }
  const origin = getApiOrigin();
  if (!origin) return clean;
  return `${origin}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function resolveImageSource(src: any) {
  if (!src) return null;
  if (typeof src === 'number' && src > 0) {
    return src;
  }
  if (typeof src === 'string') {
    const clean = src.trim();
    if (!clean || isColorString(clean)) return null;
    const resolved = toResolvableUri(clean);
    return resolved ? { uri: resolved } : null;
  }
  if (
    typeof src === 'object' &&
    typeof src.uri === 'string' &&
    src.uri.trim().length > 0 &&
    !isColorString(src.uri)
  ) {
    const resolved = toResolvableUri(src.uri);
    return resolved ? { uri: resolved } : null;
  }
  return null;
}

function normalizeDraftState(
  raw?: Record<string, any>,
): Record<string, any> | null {
  if (!raw) return null;

  const nested =
    raw.state && typeof raw.state === 'object'
      ? raw.state
      : raw.data && typeof raw.data === 'object'
        ? raw.data
        : null;
  const base: Record<string, any> = nested ? { ...raw, ...nested } : raw;

  const layer =
    Array.isArray(base.layers) && base.layers[0] ? base.layers[0] : base;

  const bgColor = isColorString(layer.background)
    ? layer.background
    : isColorString(layer.bgColor)
      ? layer.bgColor
      : isColorString(base.background)
        ? base.background
        : '#FFFFFF';

  const posterImage =
    typeof layer.posterImage === 'string' && layer.posterImage.trim()
      ? layer.posterImage
      : typeof base.posterImage === 'string' && base.posterImage.trim()
        ? base.posterImage
        : Array.isArray(base.images) && base.images[0]?.uri
          ? base.images[0].uri
          : null;

  const rawTemplate = layer.template ?? base.template ?? null;
  const fallbackTemplate =
    !rawTemplate &&
      !posterImage &&
      typeof base.imageUrl === 'string' &&
      base.imageUrl.trim() &&
      !isColorString(base.imageUrl) &&
      !isLocalPhoneUri(base.imageUrl)
      ? {
        id: 'restored-template',
        title: base.title || 'Template',
        background: { uri: toResolvableUri(base.imageUrl) },
      }
      : null;

  return {
    ...base,
    ...layer,
    texts: Array.isArray(layer.texts)
      ? layer.texts
      : Array.isArray(base.texts)
        ? base.texts
        : [],
    stickers: Array.isArray(layer.stickers)
      ? layer.stickers
      : Array.isArray(base.stickers)
        ? base.stickers
        : [],
    posterImage,
    background: bgColor,
    backgroundId: layer.backgroundId ?? base.backgroundId ?? null,
    frameId: layer.frameId ?? base.frameId ?? null,
    frameData: layer.frameData ?? base.frameData ?? null,
    frameLayoutOverrides:
      layer.frameLayoutOverrides ?? base.frameLayoutOverrides ?? undefined,
    template: rawTemplate ?? fallbackTemplate,
    watermarkOn: Boolean(
      layer.watermarkOn ??
      layer.watermarkConfig?.enabled ??
      base.watermarkOn ??
      base.watermark?.enabled,
    ),
    watermarkUri: layer.watermarkUri ?? base.watermarkUri ?? null,
    watermarkConfig:
      layer.watermarkConfig ??
      base.watermarkConfig ??
      base.watermark ??
      undefined,
    logoConfig: layer.logoConfig ?? base.logoConfig ?? undefined,
    canvasAspect: layer.canvasAspect ?? base.canvasAspect ?? 0.8,
    photoFilter: layer.photoFilter ?? base.photoFilter ?? 'none',
    photoOpacity: layer.photoOpacity ?? base.photoOpacity ?? 1,
  };
}

function hasCanvasLayers(data?: Record<string, any>): boolean {
  const s = normalizeDraftState(data);
  if (!s) return false;
  return (
    (Array.isArray(s.texts) && s.texts.length > 0) ||
    (Array.isArray(s.stickers) && s.stickers.length > 0) ||
    Boolean(s.posterImage) ||
    Boolean(s.template?.background) ||
    Boolean(s.backgroundId) ||
    Boolean(s.frameId) ||
    Boolean(s.frameData) ||
    Boolean(s.logoConfig?.enabled && s.logoConfig?.uri) ||
    (typeof s.background === 'string' && s.background !== '#FFFFFF')
  );
}

function mergeItems(
  localItems: SavedPostItem[],
  remoteItems: SavedPostItem[],
): SavedPostItem[] {
  const map = new Map<string, SavedPostItem>();

  for (const item of remoteItems) {
    map.set(item.id, item);
  }

  for (const item of localItems) {
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const existingNorm = normalizeDraftState(existing.data);
      const localNorm = normalizeDraftState(item.data);

      const existingHasTemplate = Boolean(
        existingNorm?.template?.background ||
        existingNorm?.posterImage ||
        existingNorm?.backgroundId ||
        existingNorm?.frameId ||
        existingNorm?.frameData ||
        (existingNorm?.logoConfig?.enabled && existingNorm?.logoConfig?.uri),
      );
      const localHasTemplate = Boolean(
        localNorm?.template?.background ||
        localNorm?.posterImage ||
        localNorm?.backgroundId ||
        localNorm?.frameId ||
        localNorm?.frameData ||
        (localNorm?.logoConfig?.enabled && localNorm?.logoConfig?.uri),
      );

      if (
        (!hasCanvasLayers(existing.data) && hasCanvasLayers(item.data)) ||
        (!existingHasTemplate && localHasTemplate)
      ) {
        map.set(item.id, {
          ...existing,
          imageUri: existing.imageUri || item.imageUri,
          data: {
            ...(existing.data || {}),
            ...(item.data || {}),
          },
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });
}

function mapRemotePost(p: any, forceDraft: boolean): SavedPostItem {
  const normalized = normalizeDraftState(p) ?? p;
  const rawUri = p.imageUrl || p.url || p.uri || '';
  return {
    id: String(p._id || p.id),
    title: p.title || 'Untitled post',
    imageUri: rawUri ? toResolvableUri(String(rawUri)) : undefined,
    createdAt: forceDraft ? p.updatedAt || p.createdAt : p.createdAt,
    data: normalized,
  };
}

async function ensureCurrentUserId(token: string | null): Promise<string> {
  const stored = await loadCurrentUserId();

  if (!token) {
    const fallbackUid = isValidUid(stored) ? stored : '';
    await setCurrentUserId(fallbackUid);
    return fallbackUid || 'guest';
  }

  try {
    const profileRes = await getUser();
    const user =
      profileRes?.user ??
      profileRes?.data?.user ??
      profileRes?.data ??
      profileRes;
    const resolvedId =
      user?._id || user?.id || user?.userId || user?.uid || null;
    if (resolvedId) {
      const uid = String(resolvedId);
      await setCurrentUserId(uid);
      return uid;
    }
  } catch {
    try {
      const meRes = await API.get('/auth/me');
      const user = meRes?.data?.user ?? meRes?.data?.data ?? meRes?.data;
      const resolvedId =
        user?._id || user?.id || user?.userId || user?.uid || null;
      if (resolvedId) {
        const uid = String(resolvedId);
        await setCurrentUserId(uid);
        return uid;
      }
    } catch {
      // Offline fallback
    }
  }

  if (isValidUid(stored)) {
    await setCurrentUserId(stored);
    return stored;
  }

  await setCurrentUserId('');
  return 'guest';
}

function DraftCanvasPreview({
  rawState,
  fallbackUri,
  size = THUMB_SIZE,
  allFrames,
  business,
  footerMeta,
}: {
  rawState?: Record<string, any>;
  fallbackUri?: string;
  size?: number;
  allFrames: BusinessFrame[];
  business: Business | null;
  footerMeta: Partial<FooterMeta>;
}) {
  const state = normalizeDraftState(rawState);
  const aspect = Number(state?.canvasAspect) || 1;
  const boxW = aspect >= 1 ? size : Math.round(size * aspect);
  const boxH = aspect >= 1 ? Math.round(size / aspect) : size;
  const scale = boxW / DEFAULT_CANVAS_WIDTH;
  const [posterFailed, setPosterFailed] = useState(false);

  const bgColor =
    typeof state?.background === 'string' && isColorString(state.background)
      ? state.background
      : '#FFFFFF';

  const bgPatternSource = state?.backgroundId
    ? getBackgroundById(state.backgroundId)?.source ?? null
    : null;

  const posterSource = posterFailed
    ? null
    : resolveImageSource(state?.posterImage);
  const templateSource =
    resolveImageSource(state?.template?.background) ||
    (!posterSource && !isLocalPhoneUri(fallbackUri)
      ? resolveImageSource(fallbackUri)
      : null);

  const selectedFrame: BusinessFrame | null =
    (state?.frameData as BusinessFrame | null) ??
    (state?.frameId ? allFrames.find(f => f.id === state.frameId) ?? null : null);

  const stickers: any[] = Array.isArray(state?.stickers) ? state.stickers : [];
  const texts: any[] = Array.isArray(state?.texts) ? state.texts : [];
  const logo = state?.logoConfig;
  const watermarkEnabled = Boolean(
    state?.watermarkConfig?.enabled ?? state?.watermarkOn,
  );
  const watermarkText = state?.watermarkConfig?.text || '';

  const hasAnyCanvasWork =
    Boolean(bgPatternSource) ||
    Boolean(posterSource) ||
    Boolean(templateSource) ||
    Boolean(selectedFrame) ||
    bgColor !== '#FFFFFF' ||
    stickers.length > 0 ||
    texts.length > 0 ||
    Boolean(logo?.enabled && logo?.uri);

  if (!hasAnyCanvasWork) {
    return (
      <View style={styles.thumbPlaceholder}>
        <Icon
          name="image-outline"
          size={Math.max(22, size * 0.28)}
          color="#94A3B8"
        />
      </View>
    );
  }

  const resolvedTitle =
    footerMeta.brandTitle?.trim() || business?.businessName || 'Digital Content';
  const resolvedPhone =
    footerMeta.phone?.trim() || business?.mobile || '+123456789';
  const resolvedEmail =
    footerMeta.email?.trim() || business?.email || 'info@business.com';
  const resolvedAddress =
    footerMeta.address?.trim() ||
    (typeof business?.address === 'string' ? business.address : '') ||
    '';

  const mediaHeight = selectedFrame ? Math.round(boxH * 0.87) : boxH;

  return (
    <View
      style={[
        styles.canvasThumb,
        { backgroundColor: bgColor, width: boxW, height: boxH },
      ]}
    >
      {bgPatternSource ? (
        <Image
          source={bgPatternSource}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : null}

      {posterSource ? (
        <Image
          source={posterSource}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: boxW,
            height: mediaHeight,
            opacity: state?.photoOpacity ?? 1,
          }}
          resizeMode="cover"
          onError={() => setPosterFailed(true)}
        />
      ) : null}

      {templateSource ? (
        <Image
          source={templateSource}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: boxW,
            height: mediaHeight,
          }}
          resizeMode="cover"
        />
      ) : null}

      {selectedFrame ? (
        <View style={[StyleSheet.absoluteFill, { zIndex: 5 }]} pointerEvents="none">
          <ArtisticFrameCanvas
            frame={selectedFrame}
            phone={resolvedPhone}
            email={resolvedEmail}
            address={resolvedAddress}
            website={business?.website || undefined}
            brandTitle={resolvedTitle}
            logoUri={business?.logo || undefined}
            layoutOverrides={state?.frameLayoutOverrides}
          />
        </View>
      ) : null}

      {logo?.enabled && logo?.uri && !logo?.isHidden ? (
        <Image
          source={resolveImageSource(logo.uri)!}
          style={[
            styles.canvasLayerItem,
            {
              zIndex: 8,
              left: Number(logo.x ?? 0.05) * boxW,
              top: Number(logo.y ?? 0.05) * boxH,
              width: Math.max(10, Number(logo.size ?? 64) * scale),
              height: Math.max(10, Number(logo.size ?? 64) * scale),
              opacity: logo.opacity ?? 1,
            },
          ]}
          resizeMode="contain"
        />
      ) : null}

      {stickers.map((sticker, idx) => {
        if (sticker?.isHidden) return null;
        const x = Number(sticker?.x ?? 0.4) * boxW;
        const y = Number(sticker?.y ?? 0.4) * boxH;
        const stickerSize = Math.max(10, Number(sticker?.size ?? 64) * scale);
        const stickerImg = resolveImageSource(
          sticker?.url ?? sticker?.uri ?? sticker?.image,
        );

        if (stickerImg) {
          return (
            <Image
              key={sticker?.id || `stk-${idx}`}
              source={stickerImg}
              style={[
                styles.canvasLayerItem,
                {
                  zIndex: 9,
                  left: x,
                  top: y,
                  width: stickerSize,
                  height: stickerSize,
                  opacity: sticker?.opacity ?? 1,
                },
              ]}
              resizeMode="contain"
            />
          );
        }

        const label = sticker?.emoji || sticker?.text || '';
        if (!label) return null;

        return (
          <Text
            key={sticker?.id || `stk-${idx}`}
            style={[
              styles.canvasLayerItem,
              {
                zIndex: 9,
                left: x,
                top: y,
                fontSize: stickerSize * 0.75,
                opacity: sticker?.opacity ?? 1,
              },
            ]}
          >
            {label}
          </Text>
        );
      })}

      {texts.map((t, idx) => {
        if (t?.isHidden) return null;
        const content = t?.value ?? t?.text ?? t?.content ?? '';
        if (!content || !String(content).trim()) return null;
        const x = Number(t?.x ?? 0.09) * boxW;
        const y = Number(t?.y ?? 0.38) * boxH;
        const fontSize = Math.max(5.5, Number(t?.fontSize ?? 22) * scale);

        return (
          <Text
            key={t?.id || `txt-${idx}`}
            numberOfLines={2}
            style={[
              styles.canvasLayerItem,
              {
                zIndex: 10,
                left: x,
                top: y,
                width: Math.max(20, boxW - x - 2),
                fontSize,
                lineHeight: fontSize * 1.2,
                color: t?.color || '#1E293B',
                fontWeight: (t?.fontWeight as any) || '700',
                textAlign: t?.align || 'center',
                backgroundColor: t?.backgroundColor || 'transparent',
                opacity: t?.opacity ?? 1,
              },
            ]}
          >
            {String(content)}
          </Text>
        );
      })}

      {watermarkEnabled && watermarkText ? (
        <View style={styles.watermarkStrip}>
          <Text
            style={[
              styles.watermarkStripText,
              { fontSize: Math.max(5, 11 * scale) },
            ]}
            numberOfLines={1}
          >
            {watermarkText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function SavePostScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const [activeTab, setActiveTab] = useState<TabKey>('saved');
  const [savedPosts, setSavedPosts] = useState<SavedPostItem[]>([]);
  const [drafts, setDrafts] = useState<SavedPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingDraft, setEditingDraft] = useState<Draft | null>(null);
  const [viewingPost, setViewingPost] = useState<SavedPostItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [allFrames, setAllFrames] = useState<BusinessFrame[]>(BUSINESS_FRAMES);
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [footerMeta, setFooterMeta] = useState<Partial<FooterMeta>>({});

  const markImageFailed = useCallback((id: string) => {
    setFailedImages(prev => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const token =
        (await tokenStorage.get()) ||
        (await AsyncStorage.getItem('auth_token'));

      const uid = await ensureCurrentUserId(token);

      try {
        const [customList, rawMeta] = await Promise.all([
          loadCustomFramesForCurrentUser(),
          AsyncStorage.getItem(`${SAVED_FOOTER_META_KEY}_${uid}`),
        ]);
        setAllFrames([...customList, ...BUSINESS_FRAMES]);
        if (rawMeta) setFooterMeta(JSON.parse(rawMeta));
      } catch { }

      if (uid && uid !== 'guest') {
        try {
          const [bList, activeB] = await Promise.all([
            getBusinesses(uid),
            getActiveBusiness(uid),
          ]);
          const matched =
            (activeB ? bList.find(b => b.id === activeB.id) : null) ??
            bList[0] ??
            null;
          setActiveBusiness(matched);
        } catch { }
      }

      const [downloadsList, draftsList] = await Promise.all([
        getDownloads(),
        getDrafts(),
      ]);

      let localSaved: SavedPostItem[] = downloadsList.map((d: any) => ({
        id: d.id,
        title: d.title || 'Untitled post',
        imageUri: d.uri,
        createdAt: new Date(d.createdAt).toISOString(),
        data: d.data || d,
      }));

      let localDrafts: SavedPostItem[] = draftsList.map(d => {
        const s = (d.state || {}) as any;
        const tplBg = s?.template?.background;
        const tplUri =
          typeof tplBg === 'string'
            ? tplBg
            : tplBg && typeof tplBg === 'object' && typeof tplBg.uri === 'string'
              ? tplBg.uri
              : undefined;
        const previewUri = s?.posterImage || tplUri;

        return {
          id: d.id,
          title: d.title || 'Untitled post',
          imageUri: previewUri,
          createdAt: new Date(d.updatedAt || d.createdAt).toISOString(),
          data: s,
        };
      });

      let remoteSaved: SavedPostItem[] = [];
      let remoteDrafts: SavedPostItem[] = [];

      if (token) {
        const fetchRemotePosts = async () => {
          const extractList = (res: any) => {
            const root = res.data?.data ?? res.data;
            const postsList = Array.isArray(root?.posts)
              ? root.posts
              : Array.isArray(res.data?.posts)
                ? res.data.posts
                : Array.isArray(root)
                  ? root
                  : Array.isArray(res.data)
                    ? res.data
                    : [];
            const separateDrafts = Array.isArray(root?.drafts)
              ? root.drafts.map((d: any) => ({ ...d, status: 'draft' }))
              : Array.isArray(res.data?.drafts)
                ? res.data.drafts.map((d: any) => ({ ...d, status: 'draft' }))
                : [];
            return [...postsList, ...separateDrafts];
          };

          const primary = extractList(await API.get('/posts'));
          if (primary.length > 0 || !isValidUid(uid)) {
            return primary;
          }
          try {
            return extractList(
              await API.get('/posts', { params: { userId: uid } }),
            );
          } catch {
            return primary;
          }
        };

        try {
          let allRemote = await fetchRemotePosts();

          const isDraftEntry = (p: any) =>
            p.status === 'draft' || p.isDraft === true || p.type === 'draft';

          const remoteTitles = new Set(
            allRemote.map(
              (p: any) => `${p.title || ''}_${isDraftEntry(p) ? 'd' : 's'}`,
            ),
          );

          let syncedAny = false;

          for (const d of draftsList) {
            if (!OBJECT_ID_REGEX.test(d.id)) {
              const sig = `${d.title || 'Untitled post'}_d`;
              if (!remoteTitles.has(sig)) {
                try {
                  const s = (d.state || {}) as any;
                  const tplBg = s?.template?.background;
                  const tplUri =
                    typeof tplBg === 'string'
                      ? tplBg
                      : tplBg?.uri || '';
                  const res = await API.post('/posts', {
                    title: d.title || 'Untitled post',
                    type: s.audioTrack?.uri ? 'video' : 'photo',
                    imageUrl:
                      s.posterImage && /^https?:|^data:/.test(s.posterImage)
                        ? s.posterImage
                        : tplUri && /^https?:|^data:/.test(tplUri)
                          ? tplUri
                          : '',
                    frameId: s.frameId || '',
                    frames: s.framesList || [],
                    texts: s.texts || [],
                    background: s.background || '#FFFFFF',
                    watermark: s.watermarkConfig || null,
                    stickers: s.stickers || [],
                    images: s.posterImage ? [{ uri: s.posterImage }] : [],
                    layers: [s],
                    status: 'draft',
                  });
                  const created = res.data?.post ?? res.data?.data ?? res.data;
                  const remoteId = created?._id || created?.id;
                  if (remoteId && remoteId !== d.id) {
                    await deleteDraft(d.id);
                    await saveDraftRecord({ ...d, id: String(remoteId) });
                    syncedAny = true;
                  }
                } catch { }
              }
            }
          }

          for (const dl of downloadsList) {
            if (!OBJECT_ID_REGEX.test(dl.id)) {
              const sig = `${dl.title || 'Untitled post'}_s`;
              if (!remoteTitles.has(sig)) {
                try {
                  const s = (dl.data || {}) as any;
                  const res = await API.post('/posts', {
                    title: dl.title || 'Untitled post',
                    type: s?.audioTrack?.uri ? 'video' : 'photo',
                    imageUrl:
                      dl.uri && /^https?:|^data:/.test(dl.uri) ? dl.uri : '',
                    frameId: s?.frameId || '',
                    frames: s?.framesList || [],
                    texts: s?.texts || [],
                    background: s?.background || '#FFFFFF',
                    watermark: s?.watermarkConfig || null,
                    stickers: s?.stickers || [],
                    layers: dl.data ? [dl.data] : [],
                    status: 'published',
                  });
                  const created = res.data?.post ?? res.data?.data ?? res.data;
                  const remoteId = created?._id || created?.id;
                  if (remoteId && remoteId !== dl.id) {
                    await deleteDownload(dl.id);
                    await addDownload({ ...dl, id: String(remoteId) });
                    syncedAny = true;
                  }
                } catch { }
              }
            }
          }

          if (syncedAny) {
            allRemote = await fetchRemotePosts();
            const [refreshedDl, refreshedDr] = await Promise.all([
              getDownloads(),
              getDrafts(),
            ]);
            localSaved = refreshedDl.map((d: any) => ({
              id: d.id,
              title: d.title || 'Untitled post',
              imageUri: d.uri,
              createdAt: new Date(d.createdAt).toISOString(),
              data: d.data || d,
            }));
            localDrafts = refreshedDr.map(d => {
              const s = (d.state || {}) as any;
              const tplBg = s?.template?.background;
              const tplUri =
                typeof tplBg === 'string' ? tplBg : tplBg?.uri || undefined;
              return {
                id: d.id,
                title: d.title || 'Untitled post',
                imageUri: s?.posterImage || tplUri,
                createdAt: new Date(d.updatedAt || d.createdAt).toISOString(),
                data: s,
              };
            });
          }

          remoteSaved = allRemote
            .filter((p: any) => !isDraftEntry(p))
            .map((p: any) => mapRemotePost(p, false));

          remoteDrafts = allRemote
            .filter((p: any) => isDraftEntry(p))
            .map((p: any) => mapRemotePost(p, true));
        } catch (err) {
          console.warn('[SavePostScreen] Failed to fetch remote posts:', err);
        }
      }

      setSavedPosts(mergeItems(localSaved, remoteSaved));
      setDrafts(mergeItems(localDrafts, remoteDrafts));
    } catch {
      setSavedPosts([]);
      setDrafts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleDelete = (item: SavedPostItem, type: TabKey) => {
    Alert.alert(
      type === 'saved' ? 'Delete Saved Post' : 'Delete Draft',
      'Are you sure you want to remove this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const token =
              (await tokenStorage.get()) ||
              (await AsyncStorage.getItem('auth_token'));
            const current = type === 'saved' ? savedPosts : drafts;
            if (token && OBJECT_ID_REGEX.test(item.id)) {
              try {
                await API.delete(`/posts/${item.id}`);
              } catch {
                Alert.alert(
                  'Error',
                  'Failed to delete from server. Please try again.',
                );
                return;
              }
            }
            const next = current.filter(entry => entry.id !== item.id);
            if (type === 'saved') {
              setSavedPosts(next);
              await deleteDownload(item.id);
              if (viewingPost?.id === item.id) {
                setViewingPost(null);
              }
            } else {
              setDrafts(next);
              await deleteDraft(item.id);
            }
          },
        },
      ],
    );
  };

  const handleShare = async (item: SavedPostItem) => {
    try {
      await Share.share({
        message: item.title || 'Check out my post created with DigitalContent!',
        url: item.imageUri,
      });
    } catch { }
  };

  const data = activeTab === 'saved' ? savedPosts : drafts;
  const topInset = Math.max(insets.top, StatusBar.currentHeight || 0);
  const modalCanvasSize = Math.min(screenWidth - 72, 340);

  if (editingDraft) {
    return (
      <CreateScreen
        initialDraft={editingDraft}
        onBack={() => {
          setEditingDraft(null);
          loadData();
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topInset + 12, backgroundColor: colors.card },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Save Post
        </Text>

        <View style={styles.tabRow}>
          <Pressable
            style={[
              styles.tabBtn,
              activeTab === 'saved' && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab('saved')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'saved' && styles.tabTextActive,
              ]}
            >
              Saved Posts
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.tabBtn,
              activeTab === 'drafts' && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab('drafts')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'drafts' && styles.tabTextActive,
              ]}
            >
              Drafts
            </Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : data.length === 0 ? (
        <View style={styles.center}>
          <Icon
            name={
              activeTab === 'saved'
                ? 'images-outline'
                : 'document-text-outline'
            }
            size={48}
            color={colors.subText}
          />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {activeTab === 'saved' ? 'No Saved Posts Yet' : 'No Drafts Yet'}
          </Text>
          <Text style={[styles.emptySub, { color: colors.subText }]}>
            {activeTab === 'saved'
              ? 'Posts you explicitly save will appear here.'
              : 'Unfinished posts saved as drafts will appear here.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={['#7C3AED']}
            />
          }
          renderItem={({ item }) => {
            const draftState =
              activeTab === 'drafts' ? normalizeDraftState(item.data) : null;
            const textCount = Array.isArray(draftState?.texts)
              ? draftState!.texts.filter((t: any) => !t?.id?.startsWith('frame-'))
                .length
              : 0;
            const stickerCount = Array.isArray(draftState?.stickers)
              ? draftState!.stickers.length
              : 0;
            const canvasParts = [
              textCount > 0 ? `${textCount} text` : '',
              stickerCount > 0 ? `${stickerCount} sticker` : '',
              draftState?.posterImage ? 'photo' : '',
            ].filter(Boolean);

            const hasValidImageUri =
              Boolean(item.imageUri) && !failedImages[item.id];

            const useCanvasPreview =
              activeTab === 'drafts' || !hasValidImageUri;

            return (
              <Pressable
                style={[styles.rowCard, { backgroundColor: colors.card }]}
                onPress={() => {
                  if (activeTab === 'saved') {
                    setViewingPost(item);
                  } else {
                    const state = normalizeDraftState(item.data);
                    if (state) {
                      setEditingDraft({
                        id: item.id,
                        title: item.title || 'Untitled post',
                        createdAt: item.createdAt
                          ? new Date(item.createdAt).getTime()
                          : Date.now(),
                        updatedAt: Date.now(),
                        state: state as Draft['state'],
                      });
                    }
                  }
                }}
              >
                <View style={styles.thumbWrap}>
                  {useCanvasPreview ? (
                    <>
                      <DraftCanvasPreview
                        rawState={item.data}
                        fallbackUri={item.imageUri}
                        allFrames={allFrames}
                        business={activeBusiness}
                        footerMeta={footerMeta}
                      />
                      {activeTab === 'drafts' && (
                        <View style={styles.draftCornerBadge}>
                          <Icon name="create-outline" size={11} color="#FFFFFF" />
                        </View>
                      )}
                    </>
                  ) : (
                    <Image
                      source={{ uri: item.imageUri! }}
                      style={styles.thumb}
                      resizeMode="cover"
                      onError={() => markImageFailed(item.id)}
                    />
                  )}
                </View>

                <View style={styles.rowMeta}>
                  <Text
                    style={[styles.cardTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.title || 'Untitled post'}
                  </Text>
                  {activeTab === 'drafts' && canvasParts.length > 0 && (
                    <Text style={styles.canvasSummary} numberOfLines={1}>
                      {canvasParts.join(' • ')}
                    </Text>
                  )}
                  {Boolean(item.createdAt) && (
                    <Text
                      style={[styles.cardDate, { color: colors.subText }]}
                      numberOfLines={1}
                    >
                      {new Date(item.createdAt!).toLocaleString()}
                    </Text>
                  )}
                </View>

                <View style={styles.rowActions}>
                  {activeTab === 'saved' && (
                    <Pressable
                      onPress={() => handleShare(item)}
                      style={styles.iconBtn}
                      accessibilityLabel="Share post"
                    >
                      <Icon name="share-social-outline" size={18} color="#7C3AED" />
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => handleDelete(item, activeTab)}
                    style={styles.deleteBtn}
                    accessibilityLabel="Delete item"
                  >
                    <Icon name="trash-outline" size={18} color="#EF4444" />
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* VIEW SAVED POST MODAL */}
      <Modal
        visible={Boolean(viewingPost)}
        transparent
        animationType="fade"
        onRequestClose={() => setViewingPost(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setViewingPost(null)}
        >
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: colors.card || '#FFFFFF' },
            ]}
            onPress={() => { }}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text
                  style={[styles.modalTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {viewingPost?.title || 'Saved Post'}
                </Text>
                {Boolean(viewingPost?.createdAt) && (
                  <Text
                    style={[styles.modalDate, { color: colors.subText }]}
                    numberOfLines={1}
                  >
                    {new Date(viewingPost!.createdAt!).toLocaleString()}
                  </Text>
                )}
              </View>

              <Pressable
                onPress={() => setViewingPost(null)}
                style={styles.modalCloseIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Cancel preview"
              >
                <Icon name="close" size={22} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.modalImageBox}>
              {viewingPost?.imageUri && !failedImages[viewingPost.id] ? (
                <Image
                  source={{ uri: viewingPost.imageUri }}
                  style={styles.modalImage}
                  resizeMode="contain"
                  onError={() => markImageFailed(viewingPost.id)}
                />
              ) : viewingPost && hasCanvasLayers(viewingPost.data) ? (
                <View style={styles.modalCanvasWrap}>
                  <DraftCanvasPreview
                    rawState={viewingPost.data}
                    fallbackUri={viewingPost.imageUri}
                    size={modalCanvasSize}
                    allFrames={allFrames}
                    business={activeBusiness}
                    footerMeta={footerMeta}
                  />
                </View>
              ) : (
                <View style={styles.modalPlaceholder}>
                  <Icon name="image-outline" size={48} color="#94A3B8" />
                </View>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#7C3AED' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emptyTitle: { marginTop: 12, fontSize: 16, fontWeight: '700' },
  emptySub: { marginTop: 6, fontSize: 13, textAlign: 'center' },
  listContent: { padding: 16, gap: 10 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EDE9FE',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    gap: 12,
  },
  thumbWrap: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasThumb: {
    position: 'relative',
    overflow: 'hidden',
  },
  canvasLayerItem: { position: 'absolute' },
  watermarkStrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  watermarkStripText: {
    fontSize: 5,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  thumb: { width: '100%', height: '100%' },
  thumbPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftCornerBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(124, 58, 237, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowMeta: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  canvasSummary: { fontSize: 11, fontWeight: '600', color: '#7C3AED', marginTop: 2 },
  cardDate: { fontSize: 12, marginTop: 3 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 8, borderRadius: 10, backgroundColor: '#F5F3FF' },
  deleteBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', borderRadius: 18, padding: 16, overflow: 'hidden' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  modalTitleWrap: { flex: 1 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalDate: { fontSize: 12, marginTop: 2 },
  modalCloseIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImageBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: { width: '100%', height: '100%' },
  modalCanvasWrap: { alignItems: 'center', justifyContent: 'center' },
  modalPlaceholder: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
});