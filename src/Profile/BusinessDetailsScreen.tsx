import React, { useMemo, useRef, useState } from 'react';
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
  Modal,
  PanResponder,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageEditor from '@react-native-community/image-editor';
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

const MIN_CROP_SIZE = 0.08;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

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
        placeholder={`Enter ${label} `}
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
    gap: 4,
  },
  logoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  logoSubTitle: {
    fontSize: 11,
    color: COLORS.subText,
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

  // Gallery-style Crop Modal Styles
  cropModalOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
  },
  cropHeader: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111827',
  },
  cropHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cropContainer: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  cropImage: {
    width: '100%',
    height: '100%',
  },
  cropDimMask: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 5,
  },
  cropOverlay: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  cropGridH1: {
    position: 'absolute',
    top: '33.33%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  cropGridH2: {
    position: 'absolute',
    top: '66.66%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  cropGridV1: {
    position: 'absolute',
    left: '33.33%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  cropGridV2: {
    position: 'absolute',
    left: '66.66%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  cropCornerTouch: {
    position: 'absolute',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  cropEdgeTouch: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  cropEdgePillH: {
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  cropEdgePillV: {
    width: 4,
    height: 34,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  cropBracketTL: {
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFFFFF',
  },
  cropBracketTR: {
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#FFFFFF',
  },
  cropBracketBL: {
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFFFFF',
  },
  cropBracketBR: {
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#FFFFFF',
  },
  cropBottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#111827',
    gap: 12,
  },
  cropPresetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  cropPresetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  cropPresetText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cropActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cropBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropCancelBtn: {
    backgroundColor: '#374151',
  },
  cropBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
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
  const { width, height } = useWindowDimensions();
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

  // Gallery-style Cropper States
  const [showCropModal, setShowCropModal] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [cropTargetUri, setCropTargetUri] = useState<string | null>(null);
  const [cropImageSize, setCropImageSize] = useState<{ w: number; h: number } | null>(
    null,
  );
  const [cropStageSize, setCropStageSize] = useState({
    w: width,
    h: height * 0.65,
  });
  const [cropRect, setCropRect] = useState({
    x: 0.08,
    y: 0.08,
    width: 0.84,
    height: 0.84,
  });
  const cropCallbackRef = useRef<((uri: string) => void) | null>(null);

  const containRect = useMemo(() => {
    const stageW = cropStageSize.w;
    const stageH = cropStageSize.h;
    if (!cropImageSize || stageW <= 0 || stageH <= 0) {
      return { left: 0, top: 0, width: stageW, height: stageH };
    }
    const scale = Math.min(stageW / cropImageSize.w, stageH / cropImageSize.h);
    const dispW = cropImageSize.w * scale;
    const dispH = cropImageSize.h * scale;
    return {
      left: (stageW - dispW) / 2,
      top: (stageH - dispH) / 2,
      width: dispW,
      height: dispH,
    };
  }, [cropImageSize, cropStageSize]);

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

  // 4 Edge Handles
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

  // 4 Corner Handles
  const cropTLPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const right = s.x + s.width;
        const bottomEdge = s.y + s.height;
        const newX = clamp(s.x + dx, 0, right - MIN_CROP_SIZE);
        const newY = clamp(s.y + dy, 0, bottomEdge - MIN_CROP_SIZE);
        return {
          x: newX,
          y: newY,
          width: right - newX,
          height: bottomEdge - newY,
        };
      }),
    [],
  );

  const cropTRPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const bottomEdge = s.y + s.height;
        const newY = clamp(s.y + dy, 0, bottomEdge - MIN_CROP_SIZE);
        const newW = clamp(s.width + dx, MIN_CROP_SIZE, 1 - s.x);
        return {
          x: s.x,
          y: newY,
          width: newW,
          height: bottomEdge - newY,
        };
      }),
    [],
  );

  const cropBLPan = useMemo(
    () =>
      makeCropPan((dx, dy, s) => {
        const right = s.x + s.width;
        const newX = clamp(s.x + dx, 0, right - MIN_CROP_SIZE);
        const newH = clamp(s.height + dy, MIN_CROP_SIZE, 1 - s.y);
        return {
          x: newX,
          y: s.y,
          width: right - newX,
          height: newH,
        };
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

  const openGalleryCropper = (uri: string, onPicked: (croppedUri: string) => void) => {
    cropCallbackRef.current = onPicked;
    setCropTargetUri(uri);
    setCropImageSize(null);
    setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
    Image.getSize(
      uri,
      (w, h) => setCropImageSize({ w, h }),
      () => { },
    );
    setShowCropModal(true);
  };

  const pickImage = async (onPicked: (uri: string) => void) => {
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
        openGalleryCropper(uri, onPicked);
      }
    } catch {
      Alert.alert('Error', 'Unable to open the photo gallery.');
    }
  };

  const applyCropAspectPreset = (ratio: number | null) => {
    if (!ratio || !cropImageSize) {
      setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
      return;
    }
    const imgAspect = cropImageSize.w / cropImageSize.h;
    let cw = 0.85;
    let ch = 0.85;
    if (imgAspect > ratio) {
      cw = clamp((ratio / imgAspect) * 0.85, MIN_CROP_SIZE, 1);
      ch = 0.85;
    } else {
      cw = 0.85;
      ch = clamp((imgAspect / ratio) * 0.85, MIN_CROP_SIZE, 1);
    }
    setCropRect({
      x: (1 - cw) / 2,
      y: (1 - ch) / 2,
      width: cw,
      height: ch,
    });
  };

  const applyCrop = async () => {
    if (!cropTargetUri || !cropImageSize) return;
    setIsCropping(true);

    try {
      const offsetX = clamp(
        Math.round(cropRect.x * cropImageSize.w),
        0,
        Math.max(0, cropImageSize.w - 10),
      );
      const offsetY = clamp(
        Math.round(cropRect.y * cropImageSize.h),
        0,
        Math.max(0, cropImageSize.h - 10),
      );
      const cropW = clamp(
        Math.round(cropRect.width * cropImageSize.w),
        10,
        cropImageSize.w - offsetX,
      );
      const cropH = clamp(
        Math.round(cropRect.height * cropImageSize.h),
        10,
        cropImageSize.h - offsetY,
      );

      const croppedImage = await ImageEditor.cropImage(cropTargetUri, {
        offset: { x: offsetX, y: offsetY },
        size: { width: cropW, height: cropH },
      });

      cropCallbackRef.current?.(croppedImage.uri);
      setShowCropModal(false);
    } catch (error: any) {
      console.warn(error);
      Alert.alert('Crop failed', 'Image crop nathi thai. Fari try karo.');
    } finally {
      setIsCropping(false);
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
      `Delete "${business.businessName}" ? This can't be undone.`,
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

  const cropBoxLeft = containRect.left + cropRect.x * containRect.width;
  const cropBoxTop = containRect.top + cropRect.y * containRect.height;
  const cropBoxW = cropRect.width * containRect.width;
  const cropBoxH = cropRect.height * containRect.height;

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
            <Text style={styles.logoSubTitle}>
              Tap to choose & crop with your finger
            </Text>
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

      {/* ================= GALLERY-STYLE FINGER CROP & RESIZE MODAL ================= */}
      <Modal visible={showCropModal} animationType="slide" transparent={false}>
        <View style={styles.cropModalOverlay}>
          <View style={[styles.cropHeader, { paddingTop: insets.top + 10 }]}>
            <Pressable onPress={() => setShowCropModal(false)} hitSlop={10}>
              <Icon name="close" size={24} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.cropHeaderTitle}>
              Crop & Resize{' '}
              {cropImageSize
                ? `${Math.round(cropRect.width * cropImageSize.w)} × ${Math.round(
                  cropRect.height * cropImageSize.h,
                )}`
                : ''}
            </Text>
            <Pressable
              onPress={() =>
                setCropRect({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 })
              }
              hitSlop={10}
            >
              <Text style={{ color: '#A78BFA', fontWeight: '800', fontSize: 13 }}>
                Reset
              </Text>
            </Pressable>
          </View>

          <View
            style={styles.cropContainer}
            onLayout={e => {
              const { width: sw, height: sh } = e.nativeEvent.layout;
              if (sw > 0 && sh > 0) setCropStageSize({ w: sw, h: sh });
            }}
          >
            {cropTargetUri && (
              <Image
                source={{ uri: cropTargetUri }}
                style={styles.cropImage}
                resizeMode="contain"
                onLoad={e => {
                  const src = e.nativeEvent?.source;
                  if (src?.width && src?.height) {
                    setCropImageSize({ w: src.width, h: src.height });
                  }
                }}
              />
            )}

            {cropImageSize && containRect.width > 0 && (
              <>
                {/* Dimmed Dark Masks Outside Crop Box */}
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

                {/* Center Move Box */}
                <View
                  style={[
                    styles.cropOverlay,
                    {
                      left: cropBoxLeft,
                      top: cropBoxTop,
                      width: cropBoxW,
                      height: cropBoxH,
                    },
                  ]}
                  {...cropMovePan.panHandlers}
                >
                  <View style={styles.cropGridH1} pointerEvents="none" />
                  <View style={styles.cropGridH2} pointerEvents="none" />
                  <View style={styles.cropGridV1} pointerEvents="none" />
                  <View style={styles.cropGridV2} pointerEvents="none" />
                </View>

                {/* 4 Edge Side Handles */}
                <View
                  {...cropTopPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    {
                      left: cropBoxLeft + 22,
                      top: cropBoxTop - 16,
                      width: Math.max(24, cropBoxW - 44),
                      height: 32,
                    },
                  ]}
                >
                  <View style={styles.cropEdgePillH} />
                </View>

                <View
                  {...cropBottomPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    {
                      left: cropBoxLeft + 22,
                      top: cropBoxTop + cropBoxH - 16,
                      width: Math.max(24, cropBoxW - 44),
                      height: 32,
                    },
                  ]}
                >
                  <View style={styles.cropEdgePillH} />
                </View>

                <View
                  {...cropLeftPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    {
                      left: cropBoxLeft - 16,
                      top: cropBoxTop + 22,
                      width: 32,
                      height: Math.max(24, cropBoxH - 44),
                    },
                  ]}
                >
                  <View style={styles.cropEdgePillV} />
                </View>

                <View
                  {...cropRightPan.panHandlers}
                  style={[
                    styles.cropEdgeTouch,
                    {
                      left: cropBoxLeft + cropBoxW - 16,
                      top: cropBoxTop + 22,
                      width: 32,
                      height: Math.max(24, cropBoxH - 44),
                    },
                  ]}
                >
                  <View style={styles.cropEdgePillV} />
                </View>

                {/* 4 Corner L-Bracket Handles */}
                <View
                  {...cropTLPan.panHandlers}
                  style={[
                    styles.cropCornerTouch,
                    { left: cropBoxLeft - 14, top: cropBoxTop - 14 },
                  ]}
                >
                  <View style={styles.cropBracketTL} />
                </View>

                <View
                  {...cropTRPan.panHandlers}
                  style={[
                    styles.cropCornerTouch,
                    { left: cropBoxLeft + cropBoxW - 30, top: cropBoxTop - 14 },
                  ]}
                >
                  <View style={styles.cropBracketTR} />
                </View>

                <View
                  {...cropBLPan.panHandlers}
                  style={[
                    styles.cropCornerTouch,
                    { left: cropBoxLeft - 14, top: cropBoxTop + cropBoxH - 30 },
                  ]}
                >
                  <View style={styles.cropBracketBL} />
                </View>

                <View
                  {...cropBRPan.panHandlers}
                  style={[
                    styles.cropCornerTouch,
                    {
                      left: cropBoxLeft + cropBoxW - 30,
                      top: cropBoxTop + cropBoxH - 30,
                    },
                  ]}
                >
                  <View style={styles.cropBracketBR} />
                </View>
              </>
            )}
          </View>

          <View
            style={[
              styles.cropBottomBar,
              { paddingBottom: Math.max(insets.bottom + 12, 24) },
            ]}
          >
            <View style={styles.cropPresetRow}>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() => applyCropAspectPreset(null)}
              >
                <Text style={styles.cropPresetText}>Free</Text>
              </Pressable>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() => applyCropAspectPreset(1)}
              >
                <Text style={styles.cropPresetText}>1:1</Text>
              </Pressable>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() => applyCropAspectPreset(0.8)}
              >
                <Text style={styles.cropPresetText}>4:5</Text>
              </Pressable>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() => applyCropAspectPreset(16 / 9)}
              >
                <Text style={styles.cropPresetText}>16:9</Text>
              </Pressable>
              <Pressable
                style={styles.cropPresetChip}
                onPress={() =>
                  setCropRect({ x: 0, y: 0, width: 1, height: 1 })
                }
              >
                <Text style={styles.cropPresetText}>Full</Text>
              </Pressable>
            </View>

            <View style={styles.cropActions}>
              <Pressable
                style={[styles.cropBtn, styles.cropCancelBtn]}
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
                  <Text style={styles.cropBtnText}>Apply Crop</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
