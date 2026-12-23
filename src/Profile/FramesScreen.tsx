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
  Image,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { G, Rect, Path, Circle, Polygon, Line, Polyline, Text as SvgText } from 'react-native-svg';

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
  | 'retro-browser';

export type FrameVariant = 'light' | 'dark';
export type FrameCornerShape = 'rounded' | 'sharp' | 'pill';

export type BusinessFrame = {
  id: string;
  name: string;
  category?: FrameCategory;
  primary: string;
  secondary: string;
  accent: string;
  style: FrameStyle;
  artisticLayout?: ArtisticLayout;
  variant?: FrameVariant;
  cornerShape?: FrameCornerShape;
};

export type FrameType = {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: number;
  description: string;
};

type ArtisticFrameProps = {
  frame: BusinessFrame;
  posterUri?: string | null;
  isThumbnail?: boolean;
  phone?: string;
  email?: string;
  address?: string;
  brandTitle?: string;
  logoUri?: string | null;
  onSelectField?: (field: EditableFrameField) => void;
};

const artisticCanvasStyles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  logo: {
    position: 'absolute',
    top: '2%',
    left: '3%',
    width: '24%',
    height: '18%',
  },
});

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
]);

export function ArtisticFrameCanvas({
  frame,
  phone = '',
  email = '',
  address = '',
  brandTitle = '',
  logoUri = null,
}: ArtisticFrameProps) {
  const layout = (frame.artisticLayout || '') as string;
  const secondary = frame.secondary || '#1E293B';
  const accent = frame.accent || '#DC2626';

  const safePhone = phone ?? '';
  const safeEmail = email ?? '';
  const safeAddress = address ?? '';
  const safeTitle = brandTitle ?? '';

  const phoneEmailJoin =
    safePhone && safeEmail
      ? `${safePhone}  |  ${safeEmail}`
      : safePhone || safeEmail;
  const phoneAddressJoin =
    safePhone && safeAddress
      ? `${safePhone}  |  ${safeAddress}`
      : safePhone || safeAddress;

  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const resolvedLogo = normalizeLogoUri(logoUri);

  return (
    <View style={artisticCanvasStyles.root} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* TOP BUSINESS NAME (Right Side) */}
        <SvgText
          x="95"
          y="9.5"
          fontSize="4.2"
          fontWeight="bold"
          textAnchor="end"
          fill={SECONDARY_TITLE_LAYOUTS.has(layout) ? secondary : accent}
        >
          {safeTitle}
        </SvgText>

        {/* 1. RED CORNER RIBBON */}
        {layout === 'business-red-diagonal' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.4" />
            <Polygon points="0,80 18,100 11,100 0,88" fill={accent} />
            <Polygon points="100,80 82,100 89,100 100,88" fill={accent} />
            <Rect x="0" y="92" width="100" height="8" fill={secondary} />
            <Line x1="57" y1="93.5" x2="57" y2="98.5" stroke="#FFFFFF" strokeWidth="0.35" />
            <SvgText x="32" y="96.9" fontSize="2.7" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="75" y="96.9" fontSize="2.7" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
          </G>
        )}

        {/* 2. RED CONTACT STRIP */}
        {layout === 'business-modern-04' && (
          <G>
            <Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="#374151" strokeWidth="0.5" />
            <Polygon points="1.5,1.5 22,1.5 19,3.5 3.5,3.5 3.5,24 1.5,27" fill={accent} />
            <Polygon points="98.5,1.5 78,1.5 81,3.5 96.5,3.5 96.5,24 98.5,27" fill={accent} />
            <Polygon points="0,82 18,100 0,100" fill={accent} />
            <Polygon points="100,82 82,100 100,100" fill={accent} />
            <Rect x="12" y="91.5" width="76" height="8.5" fill={secondary} />
            <SvgText x="34" y="96.8" fontSize="2.8" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="68" y="96.8" fontSize="2.8" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 3. YELLOW BLUE SPLIT (Orange Charcoal Split layout, yellow and blue colours) */}
        {layout === 'business-yellow-blue-footer' && (
          <G>
            <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
            <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
            <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
            <Rect x="97.5" y="81" width="2.5" height="19" fill="#FBBF24" />
            <SvgText x="19" y="95.4" fontSize="3.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="72" y="91.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="72" y="98.1" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 4. GREEN RED RIBBON */}
        {layout === 'business-green-red-footer' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.4" />
            <Polygon points="0,78 16,95 16,100 0,83" fill={accent} />
            <Polygon points="100,78 84,95 84,100 100,83" fill={accent} />
            <Polygon points="0,85 16,100 0,100" fill={secondary} />
            <Polygon points="100,85 84,100 100,100" fill={secondary} />
            <Polygon points="11,87 89,87 84,93.5 16,93.5" fill={accent} />
            <Rect x="16" y="93.5" width="68" height="6.5" fill={secondary} />
            <SvgText x="50" y="91.5" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="97.8" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneAddressJoin}</SvgText>
          </G>
        )}

        {/* 5. ORANGE CHARCOAL SPLIT */}
        {layout === 'business-gold-footer' && (
          <G>
            <Polyline points="35,14 95,14 95,38" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
            <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
            <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
            <Rect x="97.5" y="81" width="2.5" height="19" fill={accent} />
            <SvgText x="19" y="95.4" fontSize="3.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="72" y="91.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="72" y="98.1" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 6. BLUE ORANGE TAB */}
        {layout === 'business-blue-contact' && (
          <G>
            <Polygon points="0,0 24,0 18,4 3,4 3,24 0,28" fill={accent} />
            <Polygon points="100,0 76,0 82,4 97,4 97,24 100,28" fill={accent} />
            <Rect x="0" y="86" width="100" height="3" fill="#1E3A8A" />
            <Polygon points="37,83 63,83 66,89 34,89" fill={accent} />
            <Rect x="0" y="89" width="100" height="5.5" fill={secondary} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill="#F1F5F9" />
            <SvgText x="50" y="87" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="50" y="92.8" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#1E293B">{safeAddress}</SvgText>
          </G>
        )}

        {/* 7. NAVY GREEN SLANT */}
        {layout === 'business-modern-09' && (
          <G>
            <Polygon points="0,87 35,87 30,94 0,94" fill={secondary} />
            <Polygon points="48,87 100,87 100,94 43,94" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="16" y="91.6" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="74" y="91.6" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.1" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 8. RED BLUE DIAGONAL (header lines and footer ticks removed, only the two bars remain) */}
        {layout === 'business-modern-10' && (
          <G>
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="21" y="92" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="76" y="92" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 9. PINK DARK PILL (header lines and footer line removed, pills remain) */}
        {layout === 'business-black-contact' && (
          <G>
            <Rect x="4" y="89" width="29" height="6.5" rx="3.2" fill={accent} />
            <Rect x="39" y="88.5" width="61" height="8" rx="4" fill={secondary} />
            <Circle cx="39" cy="92.5" r="3" fill="#FFFFFF" stroke={secondary} strokeWidth="0.7" />
            <SvgText x="18.5" y="93.3" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="62" y="93.3" fontSize="2.1" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="89" y="93.3" fontSize="2.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 10. BLUE GOLD CHEVRON */}
        {layout === 'business-teal-geometric' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.45" />
            <Polygon points="0,85 24,85 30,90 0,90" fill={accent} />
            <Rect x="0" y="88.5" width="100" height="6.5" fill={secondary} />
            <Polygon points="69,87.5 100,87.5 100,96 69,96 65,91.7" fill="#FFFFFF" stroke={accent} strokeWidth="0.8" />
            <Rect x="0" y="95" width="100" height="5" fill="#FDE68A" />
            <SvgText x="41" y="92.7" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="85" y="92.7" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#0F172A">{safePhone}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#0F172A">{safeAddress}</SvgText>
          </G>
        )}

        {/* 11. TEAL DARK WAVE */}
        {layout === 'business-teal-wave' && (
          <G>
            <Path d="M0,88 Q50,80 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,93 Q50,87 100,93 L100,100 L0,100 Z" fill={secondary} />
            <SvgText x="50" y="91" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="98" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 12. PURPLE GOLD STRIP */}
        {layout === 'business-purple-gold' && (
          <G>
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="50" y="92" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827">{safeAddress}</SvgText>
          </G>
        )}

        {/* 13. CYAN NAVY SLANT */}
        {layout === 'business-cyan-navy' && (
          <G>
            <Polygon points="0,88 38,88 33,95 0,95" fill={accent} />
            <Polygon points="40,88 100,88 100,95 35,95" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill={accent} />
            <SvgText x="17" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="68" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A">{safeAddress}</SvgText>
          </G>
        )}

        {/* 14. MAROON GOLD BORDER */}
        {layout === 'business-maroon-gold' && (
          <G>
            <Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke={accent} strokeWidth="0.6" />
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Line x1="0" y1="88" x2="100" y2="88" stroke={accent} strokeWidth="1" />
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FDE68A">{safeAddress}</SvgText>
          </G>
        )}

        {/* 15. INDIGO CORAL BAR */}
        {layout === 'business-indigo-coral' && (
          <G>
            <Rect x="0" y="89" width="100" height="5.5" fill={accent} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill={secondary} />
            <SvgText x="25" y="92.7" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="72" y="92.7" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 16. EMERALD DARK PILL */}
        {layout === 'business-emerald-pill' && (
          <G>
            <Rect x="3" y="88" width="94" height="10" rx="5" fill={secondary} />
            <Rect x="3" y="88" width="32" height="10" rx="5" fill={accent} />
            <SvgText x="19" y="94" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="65" y="92.3" fontSize="2.2" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="65" y="95.7" fontSize="2.2" fontWeight="bold" textAnchor="middle" fill="#A7F3D0">{safeAddress}</SvgText>
          </G>
        )}

        {/* 17. AMBER CHARCOAL CURVE */}
        {layout === 'business-amber-curve' && (
          <G>
            <Path d="M0,90 Q30,82 60,90 Q85,96 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,94 Q35,89 70,94 Q88,97 100,92 L100,100 L0,100 Z" fill={secondary} />
            <SvgText x="50" y="92" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827">{phoneAddressJoin}</SvgText>
            <SvgText x="50" y="98.2" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
          </G>
        )}

        {/* 18. ROSE SLATE DIAGONAL */}
        {layout === 'business-rose-diagonal' && (
          <G>
            <Polygon points="0,80 14,100 0,100" fill={accent} />
            <Polygon points="100,80 86,100 100,100" fill={accent} />
            <Rect x="10" y="89" width="80" height="5.5" fill={secondary} />
            <Rect x="14" y="94.5" width="72" height="5.5" fill={accent} />
            <SvgText x="50" y="92.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneAddressJoin}</SvgText>
          </G>
        )}

        {/* 19. SKY INDIGO TAB */}
        {layout === 'business-sky-tab' && (
          <G>
            <Polygon points="32,84 68,84 72,89 28,89" fill={accent} />
            <Rect x="0" y="89" width="100" height="6" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill="#E0F2FE" />
            <SvgText x="50" y="87.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="50" y="93" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A">{safeAddress}</SvgText>
          </G>
        )}

        {/* 20. BRONZE DARK RIBBON */}
        {layout === 'business-bronze-ribbon' && (
          <G>
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Polygon points="0,88 22,88 18,100 0,100" fill={accent} />
            <Polygon points="100,88 78,88 82,100 100,100" fill={accent} />
            <SvgText x="50" y="93" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="97.8" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#FDE68A">{safeAddress}</SvgText>
          </G>
        )}

        {/* 21. VIOLET SILVER BAR */}
        {layout === 'business-violet-silver' && (
          <G>
            <Rect x="0" y="88" width="100" height="6.5" fill={secondary} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill="#F3F4F6" />
            <SvgText x="50" y="92.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>{safeAddress}</SvgText>
          </G>
        )}

        {/* 22. FOREST LIME SLANT */}
        {layout === 'business-forest-lime' && (
          <G>
            <Polygon points="0,88 45,88 40,95 0,95" fill={secondary} />
            <Polygon points="47,88 100,88 100,95 42,95" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill={secondary} />
            <SvgText x="20" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="72" y="92.5" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#14532D">{safeEmail}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safeAddress}</SvgText>
          </G>
        )}

        {/* 23. STEEL ORANGE SPLIT */}
        {layout === 'business-steel-orange' && (
          <G>
            <Rect x="0" y="88" width="50" height="7" fill={accent} />
            <Rect x="50" y="88" width="50" height="7" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill="#F1F5F9" />
            <SvgText x="25" y="92.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{safePhone}</SvgText>
            <SvgText x="75" y="92.5" fontSize="2.3" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>{safeAddress}</SvgText>
          </G>
        )}

        {/* 24. CRIMSON GOLD CHEVRON */}
        {layout === 'business-crimson-chevron' && (
          <G>
            <Rect x="0" y="88" width="100" height="7" fill={secondary} />
            <Polygon points="68,88 100,88 100,95 68,95 63,91.5" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill="#FEF2F2" />
            <SvgText x="32" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">{safeEmail}</SvgText>
            <SvgText x="84" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827">{safePhone}</SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>{safeAddress}</SvgText>
          </G>
        )}

        {/* 25. MIDNIGHT TEAL BOX */}
        {layout === 'business-midnight-teal' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.5" />
            <Rect x="0" y="87" width="100" height="13" fill={secondary} />
            <Rect x="0" y="87" width="100" height="1.5" fill={accent} />
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">{phoneEmailJoin}</SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={accent}>{safeAddress}</SvgText>
          </G>
        )}
      </Svg>

      {/* BUSINESS LOGO: business logo if it loads, bundled IIQT logo otherwise */}
      {resolvedLogo && failedLogo !== resolvedLogo ? (
        <Image
          key={resolvedLogo}
          source={{ uri: resolvedLogo }}
          style={artisticCanvasStyles.logo}
          resizeMode="contain"
          fadeDuration={0}
          onError={event => {
            console.warn('Business logo failed to load:', resolvedLogo, event?.nativeEvent);
            setFailedLogo(resolvedLogo);
          }}
        />
      ) : (
        <Image
          source={require('../Image/iiqt.png')}
          style={artisticCanvasStyles.logo}
          resizeMode="contain"
        />
      )}
    </View>
  );
}

export const FRAME_CATEGORIES: { id: FrameCategoryFilter; label: string }[] = [];
export const FRAME_TYPES: FrameType[] = [];

export const SAVED_FRAMES_KEY = '@digitalpost_saved_frames';
export const SAVED_FOOTER_META_KEY = '@digitalpost_saved_footer_meta';
export type EditableFrameField = 'phone' | 'email' | 'address' | 'brandTitle';
export type FooterMeta = { phone: string; email: string; address: string; brandTitle: string; };
const CURRENT_USER_KEY = '@digitalpost_current_user_id';
const BUSINESS_STORAGE_KEY = '@digitalcontent_business_accounts_v1';
export const savedFramesKeyForUser = (uid: string) =>
  `${SAVED_FRAMES_KEY}_${uid}`;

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
    heading: {
      fontSize: 22,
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
    businessSummaryTitle: { color: c.text, fontSize: 13, fontWeight: '800' },
    businessSummaryDetail: { color: c.subText, fontSize: 11, marginTop: 4 },
    businessError: { color: c.danger, fontSize: 12, flex: 1, marginRight: 8 },
    retryButton: { paddingHorizontal: 10, paddingVertical: 6 },
    retryButtonText: { color: c.accent, fontSize: 12, fontWeight: '800' },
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
      paddingTop: 12,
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
    name: { color: c.text, fontWeight: '800', fontSize: 12, marginTop: 8, marginHorizontal: 3 },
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
  });
}

function getLoggedInUserId(response: any): string {
  const user =
    response?.user ?? response?.data?.user ?? response?.data ?? response;
  return String(user?._id ?? user?.id ?? user?.userId ?? '').trim();
}

// ==========================================
// LOGO HELPERS
// ==========================================
const LOGO_PROTOCOLS = ['https://', 'http://', 'file://', 'content://', 'data:image/'];

const safeEncodeUri = (uri: string) => {
  try {
    return encodeURI(decodeURI(uri));
  } catch {
    return uri;
  }
};

// Accepts plain URLs, protocol-relative URLs (//cdn...), arrays, and common API image objects
function normalizeLogoUri(value: unknown, depth = 0): string | null {
  if (value == null || depth > 3) return null;

  if (typeof value === 'string') {
    let uri = value.trim();
    if (!uri) return null;
    if (uri.startsWith('//')) uri = `https:${uri}`;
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

  // Check every key containing "logo", so the exact API field name doesn't matter
  for (const key of Object.keys(b)) {
    if (!/logo/i.test(key)) continue;
    const uri = normalizeLogoUri(b[key]);
    if (uri) return uri;
  }

  if (__DEV__) {
    console.log(
      'No usable logo. Logo-related fields:',
      Object.keys(b)
        .filter(k => /logo/i.test(k))
        .map(k => [k, b[k]]),
    );
  }
  return null;
}

function toBusinessList(res: any): Business[] {
  const list = [res, res?.businesses, res?.data?.businesses, res?.data].find(
    Array.isArray,
  );
  return (list ?? []).map((item: any) => ({
    ...item,
    id: String(item.id ?? item._id),
  }));
}

// ==========================================
// FRAME THUMBNAIL — custom values first, business fallback
// ==========================================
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
}) {
  void isThumbnail;
  const { cornerShape } = frame;

  // Custom (saved) values first, then business fallback
  const companyName =
    (customTitle && customTitle.trim()) ||
    business?.businessName ||
    '';
  const mobile =
    (customPhone && customPhone.trim()) || business?.mobile || '';
  const email =
    (customEmail && customEmail.trim()) || business?.email || '';
  const address =
    (customAddress && customAddress.trim()) ||
    getBusinessAddress(business);
  const logoUri =
    normalizeLogoUri(customLogoUri) ||
    getBusinessLogo(business) ||
    null;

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
      let userId = '';
      try {
        userId = getLoggedInUserId(await getUser());
      } catch (error) {
        console.warn('getUser failed:', error);
      }
      userId = userId || (await AsyncStorage.getItem(CURRENT_USER_KEY)) || '';
      if (!userId) throw new Error('User ID not found. Please log in again.');

      const cacheKey = `${BUSINESS_STORAGE_KEY}_${userId}`;
      let list: Business[];

      try {
        const response: any = await getBusinesses(userId);
        if (__DEV__) {
          console.log('Business API response:', JSON.stringify(response));
        }
        list = toBusinessList(response);
      } catch (apiError) {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (!cached) throw apiError;
        list = toBusinessList(JSON.parse(cached));
      }

      let activeId = '';
      try {
        const active: any = await getActiveBusiness(userId);
        activeId = String(active?.id ?? active?._id ?? '');
      } catch (error) {
        console.warn('getActiveBusiness failed:', error);
      }

      if (isCurrentRequest()) {
        setSelectedBusiness(
          list.find(item => item.id === activeId) ?? list[0] ?? null,
        );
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

  const disabled = saving || loading;

  return (
    <View style={styles.root}>
      {/* SIMPLE HEADER — no decorative lines */}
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
                  <FrameThumbnail frame={frame} business={selectedBusiness} height={155} />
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

      <View style={styles.footerBottom}>
        <Pressable
          style={[styles.footerButton, savedOnce && styles.footerButtonSaved, disabled && styles.disabled]}
          onPress={saveSelectedFrames}
          disabled={disabled}
        >
          <Icon name={savedOnce ? 'checkmark-done' : 'save-outline'} size={20} color="#FFFFFF" />
          <Text style={styles.footerButtonText}>
            {saving
              ? 'Saving frames...'
              : savedOnce
                ? 'Saved ✓'
                : 'Apply Selected Frame'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}