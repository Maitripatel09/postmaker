import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import Video from 'react-native-video';
import ViewShot from 'react-native-view-shot';
import type { ViewShotRef } from 'react-native-view-shot';
import Share from 'react-native-share';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { getErrorMessage } from '../api/api';
import {
  deleteAiHistoryItem,
  generateAiImageToVideo,
  generateAiTextToImage,
  generateAiTextToVideo,
  getAiCapabilities,
  getAiHistory,
  type AiCapabilities,
  type AiGenerationMode,
  type AiGenerationRecord,
} from '../api/ai';
import {
  checkCanDownload,
  getSubscriptionStatus,
  recordImageDownload,
} from '../utils/subscription';
import { requestImageMediaPermission, requestStorageSavePermission } from '../utils/permissions';
import SubscriptionModal from '../Subscription/SubscriptionModal';
import {
  INSPIRING_CATEGORIES,
  getInspiringCategoryLabel,
} from './sections';
import type { AppLanguage, Template } from './templates';

const PURPLE = '#7C3AED';

const LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'gu', label: 'ગુજરાતી' },
];

type Props = {
  initialMode?: AiGenerationMode;
  initialLanguage?: AppLanguage;
  businessCategory?: string;
  onBack: () => void;
  onUseTemplate?: (template: Template) => void;
};

function createStyles(c: ThemeColors, topInset: number) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 4,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
      gap: 12,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextGroup: {
      flex: 1,
    },
    headerTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '800',
    },
    headerSub: {
      color: c.subText,
      fontSize: 12,
      marginTop: 2,
    },
    scrollContent: {
      padding: 18,
      paddingBottom: 40,
      gap: 16,
    },
    modeRow: {
      flexDirection: 'row',
      gap: 8,
    },
    modeChip: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 8,
      borderRadius: 12,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    modeChipActive: {
      backgroundColor: '#EDE9FE',
      borderColor: PURPLE,
    },
    modeChipText: {
      color: c.text,
      fontSize: 11,
      fontWeight: '700',
      textAlign: 'center',
    },
    modeChipTextActive: {
      color: PURPLE,
    },
    bannerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: 12,
      backgroundColor: '#FEF3C7',
    },
    bannerInfoText: {
      flex: 1,
      color: '#92400E',
      fontSize: 12,
      fontWeight: '600',
    },
    label: {
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
    },
    rowScroll: {
      flexGrow: 0,
    },
    chipRow: {
      flexDirection: 'row',
      gap: 8,
    },
    pill: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: c.iconBg,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    pillActive: {
      backgroundColor: '#EDE9FE',
      borderColor: PURPLE,
    },
    pillText: {
      color: c.text,
      fontSize: 12,
      fontWeight: '700',
    },
    pillTextActive: {
      color: PURPLE,
    },
    inputBox: {
      minHeight: 94,
      borderRadius: 14,
      backgroundColor: c.iconBg,
      padding: 14,
      color: c.text,
      fontSize: 14,
      textAlignVertical: 'top',
    },
    urlInput: {
      borderRadius: 12,
      backgroundColor: c.iconBg,
      paddingHorizontal: 14,
      paddingVertical: 11,
      color: c.text,
      fontSize: 13,
    },
    pickSourceBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: PURPLE,
      backgroundColor: '#F5F3FF',
    },
    pickSourceText: {
      color: PURPLE,
      fontSize: 13,
      fontWeight: '700',
    },
    sourcePreview: {
      width: '100%',
      height: 150,
      borderRadius: 12,
      backgroundColor: c.iconBg,
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 4,
    },
    toggleSub: {
      color: c.subText,
      fontSize: 12,
    },
    generateBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: PURPLE,
      borderRadius: 14,
      paddingVertical: 14,
    },
    generateBtnDisabled: {
      opacity: 0.6,
    },
    generateBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },
    errorBox: {
      padding: 12,
      borderRadius: 12,
      backgroundColor: '#FEE2E2',
    },
    errorText: {
      color: '#B91C1C',
      fontSize: 12,
      fontWeight: '600',
    },
    previewCard: {
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
      borderWidth: 1,
      borderColor: c.border,
    },
    previewMediaWrap: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: '#111827',
    },
    previewMedia: {
      width: '100%',
      height: '100%',
    },
    watermarkBadge: {
      position: 'absolute',
      right: 12,
      bottom: 12,
      backgroundColor: 'rgba(17, 24, 39, 0.65)',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    watermarkText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    actionRow: {
      flexDirection: 'row',
      gap: 10,
      padding: 12,
    },
    actionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 11,
      borderRadius: 10,
      backgroundColor: '#EDE9FE',
    },
    actionBtnPrimary: {
      backgroundColor: PURPLE,
    },
    actionText: {
      color: PURPLE,
      fontSize: 12,
      fontWeight: '800',
    },
    actionTextPrimary: {
      color: '#FFFFFF',
    },
    historySection: {
      marginTop: 8,
      gap: 10,
    },
    historyHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    historyTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },
    historyCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 12,
      backgroundColor: c.iconBg,
    },
    historyThumb: {
      width: 56,
      height: 56,
      borderRadius: 10,
      backgroundColor: '#1F2937',
    },
    historyMeta: {
      flex: 1,
    },
    historyPrompt: {
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
    },
    historySub: {
      color: c.subText,
      fontSize: 11,
      marginTop: 3,
    },
    loadMoreBtn: {
      alignSelf: 'center',
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 18,
      backgroundColor: '#EDE9FE',
    },
    loadMoreText: {
      color: PURPLE,
      fontSize: 12,
      fontWeight: '800',
    },
  });
}

export default function AiGeneratorScreen({
  initialMode = 'text_to_image',
  initialLanguage = 'en',
  businessCategory,
  onBack,
  onUseTemplate,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors, insets.top), [colors, insets.top]);

  const shotRef = useRef<ViewShotRef>(null);

  const [mode, setMode] = useState<AiGenerationMode>(initialMode);
  const [language, setLanguage] = useState<AppLanguage>(initialLanguage);
  const [category, setCategory] = useState<string>(
    businessCategory?.trim() || 'Motivational Thoughts',
  );
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [saveToTemplates, setSaveToTemplates] = useState(true);

  const [capabilities, setCapabilities] = useState<AiCapabilities | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<AiGenerationRecord | null>(null);

  const [history, setHistory] = useState<AiGenerationRecord[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [historyLoading, setHistoryLoading] = useState(false);

  const availableCategories = useMemo(() => {
    const base = INSPIRING_CATEGORIES.map(item => ({
      key: item.key as string,
      label: getInspiringCategoryLabel(item.key, language),
    }));
    if (
      businessCategory?.trim() &&
      !base.some(c => c.key.toLowerCase() === businessCategory.trim().toLowerCase())
    ) {
      return [
        { key: businessCategory.trim(), label: businessCategory.trim() },
        ...base,
      ];
    }
    return base;
  }, [businessCategory, language]);

  const loadHistory = useCallback(async (pageToLoad = 1, append = false) => {
    setHistoryLoading(true);
    try {
      const res = await getAiHistory({ page: pageToLoad, limit: 10 });
      setHistory(prev => (append ? [...prev, ...(res.items || [])] : res.items || []));
      setHistoryPage(res.page || pageToLoad);
      setHistoryTotalPages(res.totalPages || 1);
    } catch {
      // Unauthenticated or offline state — keep empty list quietly
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    getAiCapabilities()
      .then(setCapabilities)
      .catch(() => setCapabilities(null));
    getSubscriptionStatus()
      .then(s => setIsSubscribed(Boolean(s?.isSubscribed)))
      .catch(() => {});
    loadHistory(1, false);
  }, [loadHistory]);

  const pickImageFromGallery = async () => {
    const granted = await requestImageMediaPermission();
    if (!granted) return;

    const result = await launchImageLibrary({
      mediaType: 'photo',
      includeBase64: true,
      quality: 1,
      selectionLimit: 1,
    });

    if (result.didCancel || result.errorCode) return;
    const asset = result.assets?.[0];
    if (asset?.base64) {
      const mime = asset.type || 'image/jpeg';
      setImageBase64(`data:${mime};base64,${asset.base64}`);
      setImageUrl(asset.uri || '');
    } else if (asset?.uri) {
      setImageUrl(asset.uri);
      setImageBase64('');
    }
  };

  const handleGenerate = async () => {
    setErrorMessage(null);

    if (mode !== 'image_to_video' && !prompt.trim()) {
      setErrorMessage('Please enter a descriptive prompt first.');
      return;
    }

    if (mode === 'image_to_video' && !imageBase64 && !imageUrl.trim()) {
      setErrorMessage('Please select a photo or provide a public image URL.');
      return;
    }

    setGenerating(true);
    try {
      let response;
      if (mode === 'text_to_image') {
        response = await generateAiTextToImage({
          prompt: prompt.trim(),
          category,
          language,
          saveToTemplates,
        });
      } else if (mode === 'text_to_video') {
        response = await generateAiTextToVideo({
          prompt: prompt.trim(),
          category,
          language,
          saveToTemplates,
        });
      } else {
        response = await generateAiImageToVideo({
          imageBase64: imageBase64 || undefined,
          imageUrl: !imageBase64 ? imageUrl.trim() : undefined,
          prompt: prompt.trim() || undefined,
          category,
          language,
          saveToTemplates,
        });
      }

      if (response?.generation) {
        setCurrentResult(response.generation);
        setIsSubscribed(!response.watermarked);
        loadHistory(1, false);
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setGenerating(false);
    }
  };

  const capturePreviewUri = async (): Promise<string | null> => {
    try {
      const captured = await shotRef.current?.capture?.();
      if (!captured) return null;
      return captured.startsWith('file://') ? captured : `file://${captured}`;
    } catch {
      return null;
    }
  };

  const handleDownload = async () => {
    if (!currentResult?.mediaUrl || downloading) return;

    setDownloading(true);
    try {
      const quota = await checkCanDownload();
      setIsSubscribed(Boolean(quota.isSubscribed));
      if (!quota.canDownload) {
        setShowSubscriptionModal(true);
        return;
      }

      const granted = await requestStorageSavePermission();
      if (!granted) {
        Alert.alert('Permission Required', 'Allow storage permission to save media.');
        return;
      }

      if (currentResult.mediaType === 'image') {
        const uriToSave = isSubscribed
          ? currentResult.mediaUrl
          : (await capturePreviewUri()) || currentResult.mediaUrl;
        await CameraRoll.saveAsset(uriToSave, {
          type: 'photo',
          album: 'DigitalPost',
        });
      } else {
        try {
          await CameraRoll.saveAsset(currentResult.mediaUrl, {
            type: 'video',
            album: 'DigitalPost',
          });
        } catch {
          await Linking.openURL(currentResult.mediaUrl);
        }
      }

      await recordImageDownload();
      Alert.alert(
        'Saved!',
        isSubscribed
          ? 'Saved without watermark.'
          : 'Saved with free Digital Content watermark. Upgrade to remove watermark.',
      );
    } catch (error) {
      Alert.alert('Download Failed', getErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!currentResult?.mediaUrl) return;
    try {
      if (currentResult.mediaType === 'image') {
        const localUri = await capturePreviewUri();
        await Share.open({
          url: localUri || currentResult.mediaUrl,
          type: 'image/png',
          message: `${currentResult.prompt} • Created with Digital Content`,
          failOnCancel: false,
        });
      } else {
        await Share.open({
          title: 'Digital Content AI Video',
          message: `${currentResult.prompt}\n${currentResult.mediaUrl}`,
          failOnCancel: false,
        });
      }
    } catch (error) {
      Alert.alert('Share Failed', getErrorMessage(error));
    }
  };

  const handleOpenInStudio = () => {
    if (!currentResult?.mediaUrl || !onUseTemplate) return;
    const tpl: Template = {
      id: `ai-${currentResult._id}`,
      title: currentResult.prompt.slice(0, 60) || 'AI Design',
      category: currentResult.category || category,
      tags: ['ai-generated', currentResult.language],
      background: { uri: currentResult.thumbnailUrl || currentResult.mediaUrl },
      mediaType: currentResult.mediaType,
      mediaUrl: currentResult.mediaType === 'video' ? currentResult.mediaUrl : undefined,
      thumbnailUrl: currentResult.thumbnailUrl,
      text: currentResult.prompt.slice(0, 120),
      textColor: '#FFFFFF',
      fontSize: 28,
    };
    onUseTemplate(tpl);
  };

  const modeNotConfigured =
    capabilities &&
    ((mode === 'text_to_image' && !capabilities.textToImage) ||
      (mode === 'text_to_video' && !capabilities.textToVideo) ||
      (mode === 'image_to_video' && !capabilities.imageToVideo));

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack} accessibilityRole="button">
          <Icon name="arrow-back" size={21} color={colors.text} />
        </Pressable>
        <View style={styles.headerTextGroup}>
          <Text style={styles.headerTitle}>AI Content Studio</Text>
          <Text style={styles.headerSub}>
            Text-to-Image, Text-to-Video & Image-to-Video
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.modeRow}>
          {[
            { key: 'text_to_image' as AiGenerationMode, label: 'Text to Image' },
            { key: 'text_to_video' as AiGenerationMode, label: 'Text to Video' },
            { key: 'image_to_video' as AiGenerationMode, label: 'Image to Video' },
          ].map(item => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                style={[styles.modeChip, active && styles.modeChipActive]}
                onPress={() => {
                  setMode(item.key);
                  setErrorMessage(null);
                }}
              >
                <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {modeNotConfigured && (
          <View style={styles.bannerInfo}>
            <Icon name="information-circle-outline" size={20} color="#92400E" />
            <Text style={styles.bannerInfoText}>
              AI provider API key is not configured on backend yet. Add your key in backend `.env` to enable live generation.
            </Text>
          </View>
        )}

        <View>
          <Text style={styles.label}>Language</Text>
          <View style={styles.chipRow}>
            {LANGUAGES.map(item => {
              const active = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setLanguage(item.code)}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <Text style={styles.label}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.rowScroll}
          >
            <View style={styles.chipRow}>
              {availableCategories.map(item => {
                const active = category === item.key;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.pill, active && styles.pillActive]}
                    onPress={() => setCategory(item.key)}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {mode === 'image_to_video' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.label}>Source Image</Text>
            <Pressable style={styles.pickSourceBtn} onPress={pickImageFromGallery}>
              <Icon name="images-outline" size={18} color={PURPLE} />
              <Text style={styles.pickSourceText}>Choose Photo from Gallery</Text>
            </Pressable>
            <TextInput
              style={styles.urlInput}
              placeholder="Or paste public image URL (https://...)"
              placeholderTextColor={colors.subText}
              value={imageUrl}
              onChangeText={val => {
                setImageUrl(val);
                if (val && !val.startsWith('file://')) {
                  setImageBase64('');
                }
              }}
              autoCapitalize="none"
            />
            {(imageBase64 || imageUrl) ? (
              <Image
                source={{ uri: imageBase64 || imageUrl }}
                style={styles.sourcePreview}
                resizeMode="cover"
              />
            ) : null}
          </View>
        )}

        <View>
          <Text style={styles.label}>
            {mode === 'image_to_video' ? 'Motion Prompt (Optional)' : 'Prompt'}
          </Text>
          <TextInput
            style={styles.inputBox}
            multiline
            placeholder={
              mode === 'image_to_video'
                ? 'Describe animation style, lighting, or camera motion...'
                : 'Describe your poster or video scene...'
            }
            placeholderTextColor={colors.subText}
            value={prompt}
            onChangeText={setPrompt}
          />
        </View>

        <Pressable
          style={styles.toggleRow}
          onPress={() => setSaveToTemplates(prev => !prev)}
        >
          <View>
            <Text style={styles.label}>Save generated result to Templates</Text>
            <Text style={styles.toggleSub}>
              Appears in {category} feed automatically
            </Text>
          </View>
          <Icon
            name={saveToTemplates ? 'checkbox' : 'square-outline'}
            size={24}
            color={saveToTemplates ? PURPLE : colors.subText}
          />
        </Pressable>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <Pressable
          style={[styles.generateBtn, generating && styles.generateBtnDisabled]}
          onPress={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Icon name="sparkles" size={18} color="#FFFFFF" />
              <Text style={styles.generateBtnText}>
                {mode === 'text_to_image'
                  ? 'Generate AI Poster'
                  : mode === 'text_to_video'
                    ? 'Generate AI Video'
                    : 'Animate Image to Video'}
              </Text>
            </>
          )}
        </Pressable>

        {currentResult && (
          <View style={styles.previewCard}>
            <ViewShot
              ref={shotRef}
              options={{ format: 'png', quality: 0.95 }}
              style={styles.previewMediaWrap}
            >
              {currentResult.mediaType === 'video' ? (
                <Video
                  source={{ uri: currentResult.mediaUrl }}
                  style={styles.previewMedia}
                  resizeMode="cover"
                  controls
                  repeat
                />
              ) : (
                <Image
                  source={{ uri: currentResult.mediaUrl }}
                  style={styles.previewMedia}
                  resizeMode="cover"
                />
              )}

              {!isSubscribed && (
                <View style={styles.watermarkBadge} pointerEvents="none">
                  <Text style={styles.watermarkText}>Digital Content</Text>
                </View>
              )}
            </ViewShot>

            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionBtn, styles.actionBtnPrimary]}
                onPress={handleDownload}
                disabled={downloading}
              >
                <Icon name="download-outline" size={16} color="#FFFFFF" />
                <Text style={[styles.actionText, styles.actionTextPrimary]}>
                  {downloading ? 'Saving...' : 'Download'}
                </Text>
              </Pressable>

              <Pressable style={styles.actionBtn} onPress={handleShare}>
                <Icon name="share-social-outline" size={16} color={PURPLE} />
                <Text style={styles.actionText}>Share</Text>
              </Pressable>

              {onUseTemplate && currentResult.mediaType === 'image' && (
                <Pressable style={styles.actionBtn} onPress={handleOpenInStudio}>
                  <Icon name="create-outline" size={16} color={PURPLE} />
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>Recent AI Generations</Text>
            {historyLoading && <ActivityIndicator size="small" color={PURPLE} />}
          </View>

          {history.map(item => (
            <Pressable
              key={item._id}
              style={styles.historyCard}
              onPress={() => setCurrentResult(item)}
            >
              <Image
                source={{ uri: item.thumbnailUrl || item.mediaUrl }}
                style={styles.historyThumb}
                resizeMode="cover"
              />
              <View style={styles.historyMeta}>
                <Text style={styles.historyPrompt} numberOfLines={1}>
                  {item.prompt}
                </Text>
                <Text style={styles.historySub}>
                  {item.category} · {item.mediaType.toUpperCase()} · {item.language.toUpperCase()}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  deleteAiHistoryItem(item._id)
                    .then(() =>
                      setHistory(prev => prev.filter(row => row._id !== item._id)),
                    )
                    .catch(() => {});
                }}
                hitSlop={8}
              >
                <Icon name="trash-outline" size={18} color={colors.subText} />
              </Pressable>
            </Pressable>
          ))}

          {historyPage < historyTotalPages && (
            <Pressable
              style={styles.loadMoreBtn}
              onPress={() => loadHistory(historyPage + 1, true)}
            >
              <Text style={styles.loadMoreText}>Load More History</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <SubscriptionModal
        visible={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        initialReason="limit_reached"
        onSubscribed={status => setIsSubscribed(Boolean(status?.isSubscribed))}
      />
    </View>
  );
}
