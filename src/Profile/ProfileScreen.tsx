import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Share,
  Image,
  Modal,
  Dimensions,
  BackHandler,
  Linking,
  Pressable,
} from 'react-native';

import { Controller, useForm } from 'react-hook-form';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from '@react-native-vector-icons/ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, ThemeColors, ThemeMode } from '../theme/ThemeContext';
import { getUser, updateUser, deleteUser, logout } from '../api/auth';
import { tokenStorage, getErrorMessage } from '../api/api';
import DeviceInfo from 'react-native-device-info';
import BusinessDetailsScreen, {
  type Business,
} from './BusinessDetailsScreen';

import FramesScreen from './FramesScreen';
import PolicyScreen, { POLICIES, PolicyId } from './PolicyScreen';

import CreateScreen, {
  getDrafts,
  getDownloads,
  deleteDownload,
  deleteDraft,
  setCurrentUserId,
  type Draft,
  type Download,
} from '../Home/CreateScreen';
import {
  getStoredSelectedLanguages,
  setStoredSelectedLanguages,
  setPreferredAppLanguage,
  languageNameToCode,
} from '../Home/templateApi';

import {
  getBusinesses,
  createBusiness,
  updateBusiness,
  deleteBusiness as deleteBusinessAPI,
  getActiveBusiness,
  setActiveBusiness,
} from '../api/business';

import SubscriptionModal from '../Subscription/SubscriptionModal';
import {
  getSubscriptionStatus,
  cancelUserSubscription,
  addSubscriptionListener,
  type DownloadStatus,
} from '../utils/subscription';

// ==========================================
// SUPPORT CONTACT DETAILS (change these)
// ==========================================
const SUPPORT_PHONE = '+6357457404'; // with country code, no spaces
const SUPPORT_EMAIL = 'supports@innovateiqtechno.com';
const SUPPORT_EMAIL_SUBJECT = 'Digital Content Support';

type ProfileForm = {
  name: string;
  email: string;
};

type MenuItemProps = {
  icon: string;
  title: string;
  subtitle?: string;
  value?: string;
  danger?: boolean;
  badge?: string;
  badgeColor?: string;
  onPress: () => void;
};

type PostSection = 'drafts' | 'downloads';

const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Gujarati'];
const THEME_OPTIONS: ThemeMode[] = ['Light', 'Dark'];

const BUSINESS_STORAGE_KEY = '@digitalcontent_business_accounts_v1';

// Keep each signed-in user's offline business cache separate.
const getBusinessStorageKey = (userId: string) =>
  `${BUSINESS_STORAGE_KEY}_${userId}`;

const PURPLE_LIGHT = '#C4B5FD';
const PURPLE_BG = '#FAF8FF';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const getInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return 'U';
  }

  return words
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
};

/**
 * Finds the best available title for a draft.
 */
const getDraftTitle = (draft: Draft): string => {
  const state: any = draft.state ?? {};

  const candidates = [
    draft.title,
    state.title,
    state.name,
    state.postName,
    state.text,
    state.template?.name,
    state.template?.title,
  ];

  const found = candidates.find(
    value => typeof value === 'string' && value.trim().length > 0,
  );

  return found ? found.trim() : 'Untitled post';
};

/**
 * Supports common getUser response shapes.
 */
const extractUser = (response: any) =>
  response?.user ??
  response?.data?.user ??
  response?.data ??
  response;

const extractUserId = (response: any): string => {
  const user = extractUser(response);

  return String(user?._id ?? user?.id ?? user?.userId ?? '').trim();
};

function createStyles(c: ThemeColors, topInset = 0) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
    },
    container: {
      flex: 1,
    },
    content: {
      paddingBottom: 20,
    },
    header: {
      minHeight: 140,
      paddingTop: 20,
      paddingHorizontal: 20,
      paddingBottom: 28,
      backgroundColor: c.headerBg,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerText: {
      flex: 1,
    },
    heading: {
      fontSize: 25,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    headerSubtitle: {
      fontSize: 12,
      color: c.headerSub,
      marginTop: 4,
    },
    logo: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: c.logoBg,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 10,
    },
    profileCard: {
      marginTop: -14,
      marginHorizontal: 14,
      padding: 11,
      backgroundColor: c.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    avatar: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      fontSize: 20,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    profileDetails: {
      flex: 1,
    },
    profileName: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
    },
    profileEmail: {
      fontSize: 11,
      color: c.muted,
      marginTop: 3,
    },
    profileInput: {
      minHeight: 34,
      paddingHorizontal: 7,
      paddingVertical: 4,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.inputBorder,
      backgroundColor: c.inputBg,
      color: c.inputText,
      fontSize: 12,
      marginBottom: 4,
    },
    errorText: {
      color: c.danger,
      fontSize: 10,
      marginBottom: 3,
    },
    editButton: {
      backgroundColor: c.accent,
      borderRadius: 10,
      paddingHorizontal: 9,
      paddingVertical: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    editButtonText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    sectionTitle: {
      color: c.sectionTitle,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.5,
      marginTop: 15,
      marginBottom: 5,
      marginHorizontal: 18,
    },
    menuCard: {
      marginHorizontal: 14,
      backgroundColor: c.card,
      borderRadius: 14,
      paddingHorizontal: 11,
      paddingVertical: 2,
      borderWidth: 1,
      borderColor: c.border,
    },
    menuItem: {
      minHeight: 50,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      gap: 10,
    },
    menuIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerIcon: {
      backgroundColor: c.dangerIconBg,
    },
    menuText: {
      flex: 1,
    },
    menuTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: c.text,
    },
    menuSubtitle: {
      fontSize: 11,
      color: c.subText,
      marginTop: 2,
    },
    valueText: {
      fontSize: 11,
      color: c.muted,
      flexShrink: 1,
      textAlign: 'right',
    },
    dangerText: {
      color: c.danger,
    },
    separator: {
      height: 1,
      backgroundColor: c.separator,
      marginLeft: 46,
    },
    emptyBusiness: {
      paddingVertical: 10,
    },
    emptyBusinessText: {
      color: c.muted,
      fontSize: 12,
      textAlign: 'center',
    },
    countBadge: {
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 6,
      marginRight: 2,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    countBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: c.accent,
    },
    dropdownPanel: {
      marginTop: 2,
      marginBottom: 6,
      padding: 5,
      backgroundColor: c.card,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.panelBorder,
    },
    dropdownOption: {
      minHeight: 34,
      paddingHorizontal: 9,
      borderRadius: 6,
      marginBottom: 2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    dropdownOptionSelected: {
      backgroundColor: c.selectedBg,
    },
    dropdownOptionText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.optionText,
    },
    dropdownOptionTextSelected: {
      color: c.accent,
      fontWeight: '700',
    },
    radio: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: {
      backgroundColor: c.accent,
      borderColor: c.accent,
    },
    doneButton: {
      backgroundColor: c.accent,
      borderRadius: 6,
      paddingVertical: 7,
      marginTop: 3,
      alignItems: 'center',
    },
    doneButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    footerText: {
      textAlign: 'center',
      color: c.muted,
      fontSize: 11,
      marginTop: 14,
    },
    versionText: {
      textAlign: 'center',
      color: c.chevron,
      fontSize: 10,
      marginTop: 3,
    },
    listHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingTop: topInset + 10,
      paddingHorizontal: 12,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    listBack: {
      width: 38,
      height: 38,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.iconBg,
      zIndex: 10,
      elevation: 10,
    },
    listTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },
    listContent: {
      padding: 12,
      gap: 10,
    },
    emptyListText: {
      textAlign: 'center',
      color: c.muted,
      fontSize: 13,
      marginTop: 32,
    },

    // Subscription & Membership Card
    subscriptionCard: {
      marginHorizontal: 14,
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1.5,
      borderColor: '#C4B5FD',
      marginBottom: 4,
      shadowColor: '#7C3AED',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    subCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    subCrownWrap: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: '#FEF3C7',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#FDE68A',
    },
    subTextWrap: {
      flex: 1,
    },
    subTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    subPlanTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
      flex: 1,
    },
    subBadge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 7,
    },
    subBadgeFree: {
      backgroundColor: '#EDE9FE',
    },
    subBadgeActive: {
      backgroundColor: '#DEF7EC',
    },
    subBadgeText: {
      fontSize: 10,
      fontWeight: '800',
    },
    subBadgeTextFree: {
      color: '#7C3AED',
    },
    subBadgeTextActive: {
      color: '#03543F',
    },
    subDescription: {
      fontSize: 11,
      color: c.subText,
      marginTop: 2,
      lineHeight: 15,
    },
    subProgressSection: {
      marginTop: 10,
      paddingTop: 9,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    subProgressLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 5,
    },
    subProgressLabelText: {
      fontSize: 11,
      fontWeight: '700',
      color: c.text,
    },
    subProgressRemaining: {
      fontSize: 11,
      fontWeight: '700',
      color: '#7C3AED',
    },
    subProgressBarBg: {
      height: 6,
      borderRadius: 3,
      backgroundColor: c.iconBg,
      overflow: 'hidden',
    },
    subProgressBarFill: {
      height: '100%',
      borderRadius: 3,
      backgroundColor: '#7C3AED',
    },
    subProgressBarFillLimit: {
      backgroundColor: '#DC2626',
    },
    vipExpiryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 9,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    vipExpiryText: {
      fontSize: 11,
      fontWeight: '600',
      color: '#059669',
    },
    subCardActionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    subHighlightsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      flexWrap: 'wrap',
      flex: 1,
    },
    subActionButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    subHighlightPill: {
      fontSize: 10,
      fontWeight: '600',
      color: c.subText,
      backgroundColor: c.iconBg,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    upgradeBtnSmall: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: '#7C3AED',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 9,
    },
    upgradeBtnSmallText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    removePlanBtnSmall: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: '#DC2626',
      backgroundColor: '#FEF2F2',
    },
    removePlanBtnSmallText: {
      color: '#DC2626',
      fontSize: 11,
      fontWeight: '700',
    },
    menuBadge: {
      backgroundColor: '#EDE9FE',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 7,
      marginRight: 4,
    },
    menuBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: '#7C3AED',
    },

    // Post cards (drafts and downloads), purple light border
    postCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 8,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: PURPLE_LIGHT,
      backgroundColor: PURPLE_BG,
    },
    postCardTouchable: {
      flexDirection: 'row',
    },
    postInfo: {
      flex: 1,
    },
    postTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: c.text,
    },
    postDate: {
      fontSize: 11,
      color: c.subText,
      marginTop: 3,
    },
    postThumbWrap: {
      width: 64,
      height: 88,
      borderRadius: 8,
      overflow: 'hidden',
      position: 'relative',
      backgroundColor: '#EDE9FE',
    },
    postThumb: {
      width: '100%',
      height: '100%',
    },
    thumbPlaceholder: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.iconBg,
    },

    // Transparent draft overlay with icon
    draftOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.25)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    draftIconBubble: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: 'rgba(255,255,255,0.32)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.55)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    postDelete: {
      width: 32,
      height: 32,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: PURPLE_LIGHT,
      backgroundColor: '#FFFFFF',
    },

    // Download preview modal
    previewBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.85)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 16,
    },
    previewClose: {
      position: 'absolute',
      top: 50,
      right: 18,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    previewImage: {
      width: SCREEN_WIDTH - 32,
      height: SCREEN_HEIGHT * 0.7,
      borderRadius: 12,
    },
    previewTitle: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
      marginTop: 14,
      textAlign: 'center',
    },
    previewDate: {
      color: 'rgba(255,255,255,0.7)',
      fontSize: 12,
      marginTop: 4,
      textAlign: 'center',
    },

    // Help & Support bottom sheet
    sheetBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: c.card,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 22,
      borderWidth: 1,
      borderColor: c.border,
    },
    sheetHandle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.border,
      marginBottom: 12,
    },
    sheetTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: c.text,
    },
    sheetSubtitle: {
      fontSize: 12,
      color: c.subText,
      marginTop: 3,
      marginBottom: 10,
    },
    sheetOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.iconBg,
      marginBottom: 8,
      gap: 10,
    },
    sheetOptionIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetOptionText: {
      flex: 1,
    },
    sheetOptionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: c.text,
    },
    sheetOptionSub: {
      fontSize: 11,
      color: c.subText,
      marginTop: 2,
    },
    sheetClose: {
      marginTop: 4,
      paddingVertical: 10,
      alignItems: 'center',
      borderRadius: 10,
      backgroundColor: c.accent,
    },
    sheetCloseText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
  });
}

function MenuItem({
  icon,
  title,
  subtitle,
  value,
  danger = false,
  badge,
  badgeColor,
  onPress,
}: MenuItemProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIcon, danger && styles.dangerIcon]}>
        <Icon
          name={icon as any}
          size={20}
          color={danger ? colors.danger : colors.accentIcon}
        />
      </View>

      <View style={styles.menuText}>
        <Text style={[styles.menuTitle, danger && styles.dangerText]}>
          {title}
        </Text>

        {subtitle ? (
          <Text style={styles.menuSubtitle}>{subtitle}</Text>
        ) : null}
      </View>

      {badge ? (
        <View style={[styles.menuBadge, badgeColor ? { backgroundColor: badgeColor } : null]}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      ) : null}

      {value ? (
        <Text style={styles.valueText} numberOfLines={1}>
          {value}
        </Text>
      ) : null}

      <Icon name="chevron-forward" size={18} color={colors.chevron} />
    </TouchableOpacity>
  );
}

function Separator() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return <View style={styles.separator} />;
}

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(colors, insets.top),
    [colors, insets.top],
  );

  const [profileName, setProfileName] = useState('Digital Content User');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [editing, setEditing] = useState(false);

  // Business accounts
  const [showBusiness, setShowBusiness] = useState(false);
  const [showFrames, setShowFrames] = useState(false);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [businessesLoaded, setBusinessesLoaded] = useState(false);
  const [businessDropdown, setBusinessDropdown] = useState(true);
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(
    null,
  );
  const [businessSaving, setBusinessSaving] = useState(false);

  // Posts
  const [section, setSection] = useState<PostSection | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [openDraft, setOpenDraft] = useState<Draft | null>(null);
  const [previewDownload, setPreviewDownload] = useState<Download | null>(
    null,
  );

  // Help & Support
  const [showSupport, setShowSupport] = useState(false);

  // Subscription & VIP status
  const [subStatus, setSubStatus] = useState<DownloadStatus | null>(null);
  const [showSubscription, setShowSubscription] = useState(false);

  const loadSubscription = useCallback(async () => {
    try {
      const s = await getSubscriptionStatus();
      setSubStatus(s);
    } catch {
      // fallback
    }
  }, []);

  const confirmRemovePlan = () => {
    Alert.alert(
      'Remove Active Plan?',
      `Are you sure you want to remove your ${subStatus?.subscription?.planName ?? 'VIP Plan'}? You will return to the Free Starter Plan with 3 free downloads restored.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Remove Plan',
          style: 'destructive',
          onPress: async () => {
            const newStatus = await cancelUserSubscription();
            setSubStatus(newStatus);
            Alert.alert(
              'Plan Removed',
              'Your active plan has been removed. You are now on the Free Starter Plan with 3 free downloads available.',
            );
          },
        },
      ],
    );
  };

  useFocusEffect(
    useCallback(() => {
      loadSubscription();
    }, [loadSubscription]),
  );

  useEffect(() => {
    const unsub = addSubscriptionListener(setSubStatus);
    return unsub;
  }, []);

  // In-app policy viewer
  const [activePolicy, setActivePolicy] = useState<PolicyId | null>(null);

  // Preferences
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([
    'English',
  ]);
  const [languageDropdown, setLanguageDropdown] = useState(false);
  const [themeDropdown, setThemeDropdown] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileForm>({
    defaultValues: {
      name: 'Digital Content User',
      email: '',
    },
  });

  const refreshPosts = useCallback(async () => {
    try {
      const [d, dl] = await Promise.all([getDrafts(), getDownloads()]);
      setDrafts(d);
      setDownloads(dl);
    } catch (error) {
      console.warn('Unable to refresh posts:', error);
    }
  }, []);

  useEffect(() => {
    refreshPosts();
  }, [section, openDraft, refreshPosts]);

  // Delete draft directly, no confirmation alert
  const deleteDraftItem = async (draft: Draft) => {
    try {
      await deleteDraft(draft.id);
      await refreshPosts();
    } catch (error) {
      console.warn('Unable to delete draft:', error);
    }
  };

  // Delete download directly, no confirmation alert
  const deleteDownloadItem = async (download: Download) => {
    try {
      await deleteDownload(download.id);
      await refreshPosts();
    } catch (error) {
      console.warn('Unable to delete download:', error);
    }
  };

  // Close all sub-views and return to main profile
  const resetProfileView = useCallback(() => {
    setShowBusiness(false);
    setEditingBusiness(null);
    setShowFrames(false);
    setSection(null);
    setOpenDraft(null);
    setPreviewDownload(null);
    setShowSupport(false);
    setActivePolicy(null);
    setLanguageDropdown(false);
    setThemeDropdown(false);
    setBusinessDropdown(true);
  }, []);

  // Reset when profile tab is focused
  useFocusEffect(
    useCallback(() => {
      resetProfileView();
    }, [resetProfileView]),
  );

  // Reset when profile tab is clicked again
  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      resetProfileView();
    });

    return unsubscribe;
  }, [navigation, resetProfileView]);

  // Android hardware back: close innermost open view first
  useEffect(() => {
    const onHardwareBack = () => {
      if (activePolicy) {
        setActivePolicy(null);
        return true;
      }

      if (showSupport) {
        setShowSupport(false);
        return true;
      }

      if (previewDownload) {
        setPreviewDownload(null);
        return true;
      }

      if (openDraft) {
        setOpenDraft(null);
        return true;
      }

      if (section) {
        setSection(null);
        return true;
      }

      if (showFrames) {
        setShowFrames(false);
        return true;
      }

      if (showBusiness) {
        setShowBusiness(false);
        setEditingBusiness(null);
        return true;
      }

      // Nothing open on this screen: let the navigator handle back
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBack,
    );

    return () => subscription.remove();
  }, [
    activePolicy,
    showSupport,
    previewDownload,
    openDraft,
    section,
    showFrames,
    showBusiness,
  ]);

  /**
   * Load only the signed-in user's businesses from MongoDB.
   * Offline cache is also separated by user ID to prevent account mixing.
   */
  const loadBusinesses = useCallback(async () => {
    setBusinessesLoaded(false);
    setBusinesses([]);

    let userStorageKey: string | null = null;

    try {
      const response = await getUser();
      const userId = extractUserId(response);

      if (!userId) {
        throw new Error('User ID not found. Please log in again.');
      }

      userStorageKey = getBusinessStorageKey(userId);

      try {
        const data = await getBusinesses(userId);
        setBusinesses(data);
        await AsyncStorage.setItem(userStorageKey, JSON.stringify(data));

        const currentActive = await getActiveBusiness(userId);
        const resolvedActive =
          (currentActive ? data.find(item => item.id === currentActive.id) : null) ??
          data[0] ??
          null;
        setActiveBusinessId(resolvedActive?.id ?? null);
        await setActiveBusiness(resolvedActive, userId);
      } catch (apiError) {
        console.warn('Unable to load businesses from MongoDB:', apiError);

        // Fallback only to this user's own cache.
        const raw = await AsyncStorage.getItem(userStorageKey);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const list = parsed as Business[];
            setBusinesses(list);
            const currentActive = await getActiveBusiness(userId);
            const resolvedActive =
              (currentActive ? list.find(item => item.id === currentActive.id) : null) ??
              list[0] ??
              null;
            setActiveBusinessId(resolvedActive?.id ?? null);
            await setActiveBusiness(resolvedActive, userId);
          }
        }
      }
    } catch (error) {
      console.warn('Unable to identify/load current user businesses:', error);
      setBusinesses([]);
    } finally {
      setBusinessesLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  // Load logged-in user's profile and set per-user storage id
  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        setProfileLoading(true);

        const response = await getUser();
        const user = extractUser(response);

        if (!active) {
          return;
        }

        // Drafts and downloads are stored per user
        await setCurrentUserId(String(user?._id ?? user?.id ?? ''));

        const name = user?.name ?? 'Digital Content User';
        const email = user?.email ?? '';

        setProfileName(name);
        setProfileEmail(email);
        reset({ name, email });
      } catch (error: any) {
        if (active) {
          console.log('Could not load profile:', getErrorMessage(error));
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [reset]);

  useEffect(() => {
    let active = true;
    getStoredSelectedLanguages().then(stored => {
      if (active && stored && stored.length > 0) {
        setSelectedLanguages(stored);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleLanguage = (item: string) => {
    setSelectedLanguages(previous => {
      const removing = previous.includes(item);
      if (removing && previous.length === 1) {
        return previous;
      }

      const next = removing
        ? previous.filter(language => language !== item)
        : [...previous, item];

      setStoredSelectedLanguages(next);
      const primaryChoice = removing ? next[next.length - 1] : item;
      if (primaryChoice) {
        setPreferredAppLanguage(languageNameToCode(primaryChoice));
      }

      return next;
    });
  };

  const saveProfile = async (data: ProfileForm) => {
    try {
      setProfileLoading(true);

      const response = await updateUser({
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
      });

      const user = extractUser(response);
      const name = user?.name ?? data.name.trim();
      const email = user?.email ?? data.email.trim().toLowerCase();

      setProfileName(name);
      setProfileEmail(email);
      reset({ name, email });
      setEditing(false);

      Alert.alert('Success', 'Your profile has been updated.');
    } catch (error: any) {
      Alert.alert('Update failed', getErrorMessage(error));
    } finally {
      setProfileLoading(false);
    }
  };

  const shareApplication = async () => {
    try {
      await Share.share({
        message: 'Try Digital Content! Create and manage your custom posts.',
      });
    } catch {
      Alert.alert('Error', 'Unable to share the application.');
    }
  };

  // ==========================================
  // HELP & SUPPORT ACTIONS
  // ==========================================
  const openExternal = async (url: string, fallbackMessage: string) => {
    try {
      const supported = await Linking.canOpenURL(url);

      if (!supported) {
        Alert.alert('Not available', fallbackMessage);
        return;
      }

      await Linking.openURL(url);
    } catch {
      Alert.alert('Error', fallbackMessage);
    }
  };

  // ==========================================
  // POLICY ACTIONS (opens in-app PolicyScreen)
  // ==========================================
  const openPolicy = (id: PolicyId) => {
    setLanguageDropdown(false);
    setThemeDropdown(false);
    setActivePolicy(id);
  };

  // Opens WhatsApp chat with support number
  const handleSendMessage = () => {
    setShowSupport(false);
    const phone = SUPPORT_PHONE.replace(/[^\d]/g, '');
    const text = encodeURIComponent('Hello, I need help with Digital Content.');

    openExternal(
      `https://wa.me/${phone}?text=${text}`,
      'WhatsApp is not installed on this device.',
    );
  };

  const handleCallUs = () => {
    setShowSupport(false);
    openExternal(
      `tel:${SUPPORT_PHONE}`,
      'Calling is not available on this device.',
    );
  };

  const handleEmailUs = () => {
    setShowSupport(false);
    const subject = encodeURIComponent(SUPPORT_EMAIL_SUBJECT);
    openExternal(
      `mailto:${SUPPORT_EMAIL}?subject=${subject}`,
      'No email app is available on this device.',
    );
  };

  const openSection = (next: PostSection) => {
    setLanguageDropdown(false);
    setThemeDropdown(false);
    setSection(next);
  };

  const openFrames = () => {
    setLanguageDropdown(false);
    setThemeDropdown(false);
    setShowFrames(true);
  };

  const closeSection = () => {
    setPreviewDownload(null);
    setSection(null);
  };

  const confirmLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch {
            // Even if logout API fails, clear local token
          } finally {
            await tokenStorage.clear();
            await setCurrentUserId('');

            navigation.reset({
              index: 0,
              routes: [{ name: 'SignIn' }],
            });
          }
        },
      },
    ]);
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Account deletion is permanent. Do you want to continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteUser();

              await tokenStorage.clear();
              await AsyncStorage.removeItem(BUSINESS_STORAGE_KEY);
              await setCurrentUserId('');

              Alert.alert(
                'Account deleted',
                'Your account has been deleted.',
              );

              navigation.reset({
                index: 0,
                routes: [{ name: 'SignIn' }],
              });
            } catch (error: any) {
              Alert.alert('Delete failed', getErrorMessage(error));
            }
          },
        },
      ],
    );
  };

  /**
   * Update an existing MongoDB business, or create a separate document
   * when this is a new business account.
   */
  const saveBusiness = async (savedBusiness: Business): Promise<void> => {
    if (businessSaving) {
      return;
    }

    try {
      setBusinessSaving(true);

      const userResponse = await getUser();
      const userId = extractUserId(userResponse);

      if (!userId) {
        throw new Error('User ID not found. Please log in again.');
      }

      const userStorageKey = getBusinessStorageKey(userId);
      const existingBackendBusiness = businesses.find(
        item => item.id === savedBusiness.id,
      );

      const savedToBackend = existingBackendBusiness
        ? await updateBusiness(userId, existingBackendBusiness.id, savedBusiness)
        : await createBusiness(userId, savedBusiness);

      setBusinesses(previous => {
        const index = previous.findIndex(
          item => item.id === existingBackendBusiness?.id || item.id === savedToBackend.id,
        );
        const updated = index === -1
          ? [...previous, savedToBackend]
          : previous.map((item, i) => i === index ? savedToBackend : item);

        AsyncStorage.setItem(userStorageKey, JSON.stringify(updated)).catch(error => {
          console.warn('Unable to save business cache:', error);
        });

        return updated;
      });

      setActiveBusinessId(savedToBackend.id);
      await setActiveBusiness(savedToBackend, userId);
    } catch (error: any) {
      console.error('Save business failed:', error?.response?.data ?? error);
      Alert.alert('Business save failed', getErrorMessage(error));
      throw error;
    } finally {
      setBusinessSaving(false);
    }
  };

  /**
   * Delete the backend record first, then update local UI.
   */
  const deleteBusiness = async (id: string): Promise<void> => {
    try {
      const userResponse = await getUser();
      const userId = extractUserId(userResponse);

      if (!userId) {
        throw new Error('User ID not found. Please log in again.');
      }

      const existingBackendBusiness = businesses.find(
        item => item.id === id,
      );

      if (existingBackendBusiness) {
        await deleteBusinessAPI(userId, id);
      }

      const updated = businesses.filter(item => item.id !== id);

      setBusinesses(updated);

      await AsyncStorage.setItem(
        getBusinessStorageKey(userId),
        JSON.stringify(updated),
      );

      if (activeBusinessId === id || updated.length === 0) {
        const nextActive = updated[0] ?? null;
        setActiveBusinessId(nextActive?.id ?? null);
        await setActiveBusiness(nextActive, userId);
      }

      setShowBusiness(false);
      setEditingBusiness(null);
    } catch (error: any) {
      console.error('Delete business failed:', error?.response?.data ?? error);

      Alert.alert('Delete failed', getErrorMessage(error));

      throw error;
    }
  };

  // In-app policy viewer (Privacy, Terms, Refund)
  if (activePolicy !== null) {
    return (
      <PolicyScreen
        initialPolicy={activePolicy}
        onBack={() => setActivePolicy(null)}
      />
    );
  }

  // Draft editor
  if (openDraft) {
    return (
      <CreateScreen
        initialDraft={openDraft}
        onBack={() => setOpenDraft(null)}
      />
    );
  }

  // Downloaded Posts also includes saved drafts
  if (section) {
    return (
      <View style={styles.screen}>
        <View style={styles.listHeader}>
          <TouchableOpacity
            onPress={closeSection}
            style={styles.listBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Icon name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.listTitle}>Downloaded Posts</Text>
        </View>

        <ScrollView contentContainerStyle={styles.listContent}>
          {drafts.length === 0 && downloads.length === 0 && (
            <Text style={styles.emptyListText}>
              Your saved drafts and downloaded posts will appear here.
            </Text>
          )}

          {drafts.map(d => {
            const draftTitle = getDraftTitle(d);

            // Prefer a user-picked image. If none exists, show the selected template.
            const pickedImage = d.state?.posterImage;
            const templateBackground = d.state?.template?.background;
            const draftImageSource: any = pickedImage
              ? { uri: pickedImage }
              : typeof templateBackground === 'number'
                ? templateBackground
                : typeof templateBackground === 'string'
                  ? { uri: templateBackground }
                  : templateBackground?.uri
                    ? { uri: templateBackground.uri }
                    : templateBackground ?? null;

            return (
              <View key={d.id} style={styles.postCard}>
                <TouchableOpacity
                  style={styles.postCardTouchable}
                  onPress={() => setOpenDraft(d)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`Open draft ${draftTitle} in editor`}
                >
                  <View style={styles.postThumbWrap}>
                    {draftImageSource ? (
                      <Image
                        source={draftImageSource}
                        style={styles.postThumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.thumbPlaceholder}>
                        <Icon
                          name="image-outline"
                          size={24}
                          color={colors.accentIcon}
                        />
                      </View>
                    )}

                    {/* Transparent overlay with a light icon bubble */}
                    <View style={styles.draftOverlay} pointerEvents="none">
                      <View style={styles.draftIconBubble}>
                        <Icon
                          name="document-text-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.postInfo}
                  onPress={() => setOpenDraft(d)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.postTitle} numberOfLines={2}>
                    {draftTitle}
                  </Text>
                  <Text style={styles.postDate}>
                    {new Date(d.updatedAt || d.createdAt).toLocaleString()}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.postDelete}
                  onPress={() => deleteDraftItem(d)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete draft ${draftTitle}`}
                >
                  <Icon
                    name="trash-outline"
                    size={16}
                    color={colors.danger}
                  />
                </TouchableOpacity>
              </View>
            );
          })}

          {downloads.map(d => (
            <View key={d.id} style={styles.postCard}>
              <TouchableOpacity
                style={styles.postCardTouchable}
                onPress={() => setPreviewDownload(d)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`View ${d.title}`}
              >
                <View style={styles.postThumbWrap}>
                  <Image
                    source={{ uri: d.uri }}
                    style={styles.postThumb}
                    resizeMode="cover"
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.postInfo}
                onPress={() => setPreviewDownload(d)}
                activeOpacity={0.7}
              >
                <Text style={styles.postTitle} numberOfLines={2}>
                  {d.title}
                </Text>

                <Text style={styles.postDate}>
                  {new Date(d.createdAt).toLocaleString()}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.postDelete}
                onPress={() => deleteDownloadItem(d)}
                accessibilityRole="button"
                accessibilityLabel={`Delete download ${d.title}`}
              >
                <Icon
                  name="trash-outline"
                  size={16}
                  color={colors.danger}
                />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        {/* Download preview: only render when open */}
        {previewDownload && (
          <Modal
            visible
            transparent
            animationType="fade"
            onRequestClose={() => setPreviewDownload(null)}
          >
            <View style={styles.previewBackdrop}>
              <TouchableOpacity
                style={styles.previewClose}
                onPress={() => setPreviewDownload(null)}
                accessibilityRole="button"
                accessibilityLabel="Close preview"
              >
                <Icon name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>

              <Image
                source={{ uri: previewDownload.uri }}
                style={styles.previewImage}
                resizeMode="contain"
              />

              <Text style={styles.previewTitle} numberOfLines={2}>
                {previewDownload.title}
              </Text>

              <Text style={styles.previewDate}>
                {new Date(previewDownload.createdAt).toLocaleString()}
              </Text>
            </View>
          </Modal>
        )}
      </View>
    );
  }

  // Frame chooser
  if (showFrames) {
    return <FramesScreen onBack={() => setShowFrames(false)} />;
  }

  // Business editor
  if (showBusiness) {
    return (
      <BusinessDetailsScreen
        business={editingBusiness}
        onBack={() => {
          setShowBusiness(false);
          setEditingBusiness(null);
        }}
        onSave={saveBusiness}
        onDelete={deleteBusiness}
        onFinish={() => {
          setShowBusiness(false);
          setEditingBusiness(null);
          setShowFrames(true);
        }}
      />
    );
  }

  const usedFreeDownloads = subStatus?.freeDownloadsUsed ?? 0;
  const freeProgressWidth = `${Math.min(100, (usedFreeDownloads / 3) * 100)}%` as const;
  const isFreeLimitReached = usedFreeDownloads >= 3;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.heading}>My Profile</Text>
            <Text style={styles.headerSubtitle}>
              Manage your profile and settings
            </Text>
          </View>

          <View style={styles.logo}>
            <Icon name="paper-plane-outline" size={24} color="#FFFFFF" />
          </View>
        </View>

        {/* Profile */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitials}>
              {getInitials(profileName)}
            </Text>
          </View>

          <View style={styles.profileDetails}>
            {editing ? (
              <>
                <Controller
                  control={control}
                  name="name"
                  rules={{ required: 'Name is required' }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={styles.profileInput}
                      placeholder="Full name"
                      placeholderTextColor={colors.chevron}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                  )}
                />

                {errors.name && (
                  <Text style={styles.errorText}>
                    {errors.name.message}
                  </Text>
                )}

                <Controller
                  control={control}
                  name="email"
                  rules={{
                    required: 'Email is required',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Enter a valid email',
                    },
                  }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={styles.profileInput}
                      placeholder="Email address"
                      placeholderTextColor={colors.chevron}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  )}
                />

                {errors.email && (
                  <Text style={styles.errorText}>
                    {errors.email.message}
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text style={styles.profileName}>
                  {profileLoading ? 'Loading profile...' : profileName}
                </Text>

                <Text style={styles.profileEmail}>
                  {profileEmail || 'Your account profile'}
                </Text>
              </>
            )}
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => {
              if (editing) {
                handleSubmit(saveProfile)();
              } else {
                setEditing(true);
              }
            }}
            disabled={profileLoading}
          >
            <Icon
              name={editing ? 'checkmark-outline' : 'create-outline'}
              size={16}
              color="#FFFFFF"
            />

            <Text style={styles.editButtonText}>
              {editing ? 'Save' : 'Edit Profile'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SUBSCRIPTION & VIP MEMBERSHIP */}
        <Text style={styles.sectionTitle}>SUBSCRIPTION & VIP MEMBERSHIP</Text>

        <TouchableOpacity
          style={styles.subscriptionCard}
          activeOpacity={0.88}
          onPress={() => setShowSubscription(true)}
        >
          <View style={styles.subCardTop}>
            <View style={styles.subCrownWrap}>
              <Icon name="sparkles" size={19} color="#F59E0B" />
            </View>

            <View style={styles.subTextWrap}>
              <View style={styles.subTitleRow}>
                <Text style={styles.subPlanTitle}>
                  {subStatus?.isSubscribed
                    ? `Membership Active (${subStatus.subscription.planName})`
                    : 'Free Starter Plan'}
                </Text>
                <View
                  style={[
                    styles.subBadge,
                    subStatus?.isSubscribed ? styles.subBadgeActive : styles.subBadgeFree,
                  ]}
                >
                  <Text
                    style={[
                      styles.subBadgeText,
                      subStatus?.isSubscribed ? styles.subBadgeTextActive : styles.subBadgeTextFree,
                    ]}
                  >
                    {subStatus?.isSubscribed ? 'MEMBERSHIP' : 'FREE TRIAL'}
                  </Text>
                </View>
              </View>

              <Text style={styles.subDescription}>
                {subStatus?.isSubscribed
                  ? 'Unlimited poster & video downloads • No watermark'
                  : '3 free image downloads included • Upgrade for unlimited'}
              </Text>
            </View>
          </View>

          {/* Progress / Status indicator */}
          {!subStatus?.isSubscribed ? (
            <View style={styles.subProgressSection}>
              <View style={styles.subProgressLabels}>
                <Text style={styles.subProgressLabelText}>
                  Free Downloads: {usedFreeDownloads} / 3 Used
                </Text>
                <Text style={styles.subProgressRemaining}>
                  {subStatus?.remainingFree ?? 3} Left
                </Text>
              </View>
              <View style={styles.subProgressBarBg}>
                <View
                  style={[
                    styles.subProgressBarFill,
                    { width: freeProgressWidth },
                    isFreeLimitReached && styles.subProgressBarFillLimit,
                  ]}
                />
              </View>
            </View>
          ) : (
            <View style={styles.vipExpiryRow}>
              <Icon name="calendar-outline" size={13} color="#059669" />
              <Text style={styles.vipExpiryText}>
                {subStatus.subscription.expiryDate
                  ? `Active until ${new Date(subStatus.subscription.expiryDate).toLocaleDateString()}`
                  : 'Active Plan • Unlimited Access'}
              </Text>
            </View>
          )}

          {/* Action button inside card */}
          <View style={styles.subCardActionRow}>
            <View style={styles.subHighlightsRow} />

            <View style={styles.subActionButtons}>
              {subStatus?.isSubscribed && (
                <TouchableOpacity
                  style={styles.removePlanBtnSmall}
                  onPress={e => {
                    e.stopPropagation?.();
                    confirmRemovePlan();
                  }}
                  activeOpacity={0.75}
                >
                  <Icon name="trash-outline" size={11} color="#DC2626" />
                  <Text style={styles.removePlanBtnSmallText}>Remove</Text>
                </TouchableOpacity>
              )}
              <View style={styles.upgradeBtnSmall}>
                <Text style={styles.upgradeBtnSmallText}>
                  {subStatus?.isSubscribed ? 'Manage Plan' : 'Upgrade Plan'}
                </Text>
                <Icon name="chevron-forward" size={12} color="#FFFFFF" />
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Business Accounts */}
        <Text style={styles.sectionTitle}>BUSINESS</Text>

        <View style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => setBusinessDropdown(previous => !previous)}
            accessibilityRole="button"
            accessibilityLabel="Toggle business accounts"
          >
            <View style={styles.menuIcon}>
              <Icon
                name="briefcase-outline"
                size={20}
                color={colors.accentIcon}
              />
            </View>

            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>Business Account</Text>

              <Text style={styles.menuSubtitle}>
                {businessesLoaded
                  ? `${businesses.length} account${businesses.length === 1 ? '' : 's'
                  }`
                  : 'Loading accounts...'}
              </Text>
            </View>

            <Icon
              name={businessDropdown ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.chevron}
            />
          </TouchableOpacity>

          {businessDropdown && (
            <>
              <Separator />

              <MenuItem
                icon="add-circle-outline"
                title="Add Business"
                subtitle="Create a new business profile"
                onPress={() => {
                  setEditingBusiness(null);
                  setShowBusiness(true);
                }}
              />

              {businesses.map(business => {
                const isSelected = activeBusinessId === business.id;
                return (
                  <React.Fragment key={business.id}>
                    <Separator />

                    <View style={styles.menuItem}>
                      <TouchableOpacity
                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                        activeOpacity={0.7}
                        onPress={async () => {
                          setActiveBusinessId(business.id);
                          try {
                            const userResponse = await getUser();
                            const userId = extractUserId(userResponse);
                            await setActiveBusiness(business, userId || undefined);
                          } catch {
                            await setActiveBusiness(business);
                          }
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${business.businessName || 'business'} as active`}
                      >
                        <View style={styles.menuIcon}>
                          <Icon
                            name="briefcase-outline"
                            size={20}
                            color={colors.accentIcon}
                          />
                        </View>

                        <View style={styles.menuText}>
                          <Text style={styles.menuTitle}>
                            {business.businessName || 'Untitled Business'}
                          </Text>
                          <Text style={styles.menuSubtitle}>
                            {business.category || 'No category'}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.menuBadge,
                            isSelected && { backgroundColor: '#DCFCE7' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.menuBadgeText,
                              isSelected && { color: '#15803D' },
                            ]}
                          >
                            {isSelected ? 'Active' : 'Use'}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          setEditingBusiness(business);
                          setShowBusiness(true);
                        }}
                        hitSlop={8}
                        style={{ paddingLeft: 6, paddingVertical: 4 }}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${business.businessName || 'business'}`}
                      >
                        <Icon
                          name="create-outline"
                          size={19}
                          color={colors.accentIcon}
                        />
                      </TouchableOpacity>
                    </View>
                  </React.Fragment>
                );
              })}

              {businesses.length === 0 && businessesLoaded && (
                <View style={styles.emptyBusiness}>
                  <Text style={styles.emptyBusinessText}>
                    No business accounts added yet.
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* My Content */}
        <Text style={styles.sectionTitle}>MY CONTENT</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="sparkles"
            title="Upgrade Subscription"
            subtitle={
              subStatus?.isSubscribed
                ? `${subStatus.subscription.planName} • Active`
                : `${subStatus?.remainingFree ?? 3} of 3 free downloads left`
            }
            badge={subStatus?.isSubscribed ? 'MEMBER' : 'UPGRADE'}
            badgeColor={subStatus?.isSubscribed ? '#DEF7EC' : '#EDE9FE'}
            onPress={() => setShowSubscription(true)}
          />

          <Separator />

          <MenuItem
            icon="download-outline"
            title="Downloaded Posts"
            subtitle="View your saved downloads"
            onPress={() => openSection('downloads')}
          />

          <Separator />

          <MenuItem
            icon="albums-outline"
            title="Choose Business Frame"
            subtitle="Select up to 5 business frame designs"
            onPress={openFrames}
          />
        </View>

        {/* Preferences */}
        <Text style={styles.sectionTitle}>PREFERENCES</Text>

        <View style={styles.menuCard}>
          {/* Content Language */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              setThemeDropdown(false);
              setLanguageDropdown(previous => !previous);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.menuIcon}>
              <Icon
                name="globe-outline"
                size={20}
                color={colors.accentIcon}
              />
            </View>

            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>Content Language</Text>

              <Text style={styles.menuSubtitle} numberOfLines={1}>
                {selectedLanguages.join(', ')}
              </Text>
            </View>

            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {selectedLanguages.length}
              </Text>
            </View>

            <Icon
              name={languageDropdown ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.chevron}
            />
          </TouchableOpacity>

          {languageDropdown && (
            <View style={styles.dropdownPanel}>
              {LANGUAGE_OPTIONS.map(lang => {
                const selected = selectedLanguages.includes(lang);

                return (
                  <TouchableOpacity
                    key={lang}
                    style={[
                      styles.dropdownOption,
                      selected && styles.dropdownOptionSelected,
                    ]}
                    onPress={() => toggleLanguage(lang)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownOptionText,
                        selected && styles.dropdownOptionTextSelected,
                      ]}
                    >
                      {lang}
                    </Text>

                    <View
                      style={[
                        styles.radio,
                        selected && styles.radioSelected,
                      ]}
                    >
                      {selected && (
                        <Icon name="checkmark" size={10} color="#FFFFFF" />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => setLanguageDropdown(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.doneButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}

          <Separator />

          {/* Application Theme */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              setLanguageDropdown(false);
              setThemeDropdown(previous => !previous);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.menuIcon}>
              <Icon
                name="color-palette-outline"
                size={20}
                color={colors.accentIcon}
              />
            </View>

            <View style={styles.menuText}>
              <Text style={styles.menuTitle}>Application Theme</Text>
              <Text style={styles.menuSubtitle}>
                Customize app appearance
              </Text>
            </View>

            <Text style={styles.valueText}>{mode}</Text>

            <Icon
              name={themeDropdown ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.chevron}
            />
          </TouchableOpacity>

          {themeDropdown && (
            <View style={styles.dropdownPanel}>
              {THEME_OPTIONS.map(item => {
                const selected = mode === item;

                return (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.dropdownOption,
                      selected && styles.dropdownOptionSelected,
                    ]}
                    onPress={() => {
                      setMode(item);
                      setThemeDropdown(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownOptionText,
                        selected && styles.dropdownOptionTextSelected,
                      ]}
                    >
                      {item}
                    </Text>

                    {selected && (
                      <Icon
                        name="checkmark"
                        size={15}
                        color={colors.accent}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Separator />

          <MenuItem
            icon="share-social-outline"
            title="Share Application"
            subtitle="Share Digital Content with friends"
            onPress={shareApplication}
          />
        </View>

        {/* Support & Privacy */}
        <Text style={styles.sectionTitle}>SUPPORT & PRIVACY</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="headset-outline"
            title="Help & Support"
            subtitle="Message, call or email our team"
            onPress={() => setShowSupport(true)}
          />

          {POLICIES.map(policy => (
            <React.Fragment key={policy.id}>
              <Separator />

              <MenuItem
                icon={policy.icon}
                title={policy.title}
                subtitle={policy.description}
                onPress={() => openPolicy(policy.id)}
              />
            </React.Fragment>
          ))}
        </View>

        {/* Account */}
        <Text style={styles.sectionTitle}>ACCOUNT</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="trash-outline"
            title="Delete Account"
            subtitle="Permanently delete your account"
            danger
            onPress={confirmDeleteAccount}
          />

          <Separator />

          <MenuItem
            icon="log-out-outline"
            title="Logout"
            subtitle="Sign out of your account"
            danger
            onPress={confirmLogout}
          />
        </View>

        <Text style={styles.footerText}>Digital Content • Made with care</Text>

        <Text style={styles.versionText}>
          Version {DeviceInfo.getVersion()}
        </Text>
      </ScrollView>

      {/* Help & Support bottom sheet */}
      <Modal
        visible={showSupport}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSupport(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setShowSupport(false)}
        >
          <Pressable style={styles.sheet} onPress={() => { }}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>Help & Support</Text>
            <Text style={styles.sheetSubtitle}>
              How would you like to reach us?
            </Text>

            <TouchableOpacity
              style={styles.sheetOption}
              activeOpacity={0.7}
              onPress={handleSendMessage}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <View style={styles.sheetOptionIcon}>
                <Icon
                  name="chatbubble-ellipses-outline"
                  size={18}
                  color={colors.accentIcon}
                />
              </View>
              <View style={styles.sheetOptionText}>
                <Text style={styles.sheetOptionTitle}>Send Message</Text>
                <Text style={styles.sheetOptionSub}>
                  Chat with us on WhatsApp
                </Text>
              </View>
              <Icon name="chevron-forward" size={17} color={colors.chevron} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetOption}
              activeOpacity={0.7}
              onPress={handleCallUs}
              accessibilityRole="button"
              accessibilityLabel="Call us"
            >
              <View style={styles.sheetOptionIcon}>
                <Icon
                  name="call-outline"
                  size={18}
                  color={colors.accentIcon}
                />
              </View>
              <View style={styles.sheetOptionText}>
                <Text style={styles.sheetOptionTitle}>Call Us</Text>
                <Text style={styles.sheetOptionSub}>{SUPPORT_PHONE}</Text>
              </View>
              <Icon name="chevron-forward" size={17} color={colors.chevron} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetOption}
              activeOpacity={0.7}
              onPress={handleEmailUs}
              accessibilityRole="button"
              accessibilityLabel="Email us"
            >
              <View style={styles.sheetOptionIcon}>
                <Icon
                  name="mail-outline"
                  size={18}
                  color={colors.accentIcon}
                />
              </View>
              <View style={styles.sheetOptionText}>
                <Text style={styles.sheetOptionTitle}>Email Us</Text>
                <Text style={styles.sheetOptionSub}>{SUPPORT_EMAIL}</Text>
              </View>
              <Icon name="chevron-forward" size={17} color={colors.chevron} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetClose}
              activeOpacity={0.8}
              onPress={() => setShowSupport(false)}
            >
              <Text style={styles.sheetCloseText}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Subscription Modal */}
      <SubscriptionModal
        visible={showSubscription}
        onClose={() => setShowSubscription(false)}
        initialReason="profile_upgrade"
        onSubscribed={s => setSubStatus(s)}
      />
    </View>
  );
}