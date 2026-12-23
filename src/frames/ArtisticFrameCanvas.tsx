import React, { useState } from 'react';
import { StyleSheet, View, Image } from 'react-native';
import Svg, {
  G,
  Rect,
  Path,
  Circle,
  Polygon,
  Line,
  Polyline,
  Text as SvgText,
  TSpan,
} from 'react-native-svg';

import type { BusinessFrame } from './types';

export type EditableFrameField = 'brandTitle' | 'phone' | 'email' | 'address';

type Props = {
  frame: BusinessFrame;
  posterUri?: string | null;
  isThumbnail?: boolean;
  phone?: string;
  email?: string;
  address?: string;
  brandTitle?: string;
  logoUri?: string | null;
  onSelectField?: (field: EditableFrameField) => void;
  hiddenFields?: EditableFrameField[];
};

const styles = StyleSheet.create({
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
  phone = '+123456789',
  email = 'info@innovateiqtechno.com',
  address = 'KBC Valsad',
  brandTitle = 'Digital Content',
  logoUri = null,
  onSelectField,
  hiddenFields,
}: Props) {
  const layout = frame.artisticLayout || '';
  const secondary = frame.secondary || '#1E293B';
  const accent = frame.accent || '#DC2626';

  const safePhone = phone ?? '';
  const safeEmail = email ?? '';
  const safeAddress = address ?? '';
  const safeTitle = brandTitle ?? '';

  const hiddenSet = new Set<EditableFrameField>(hiddenFields ?? []);
  const showTitle = !hiddenSet.has('brandTitle');
  const showPhone = !hiddenSet.has('phone');
  const showEmail = !hiddenSet.has('email');
  const showAddress = !hiddenSet.has('address');

  const phoneText = showPhone ? safePhone : '';
  const emailText = showEmail ? safeEmail : '';
  const addressText = showAddress ? safeAddress : '';

  const fieldPress = (field: EditableFrameField) =>
    onSelectField ? () => onSelectField(field) : undefined;

  const renderPhoneEmailSpans = () => (
    <>
      {showPhone && safePhone ? (
        <TSpan onPress={fieldPress('phone')}>{safePhone}</TSpan>
      ) : null}
      {showPhone && showEmail && safePhone && safeEmail ? (
        <TSpan>{'  |  '}</TSpan>
      ) : null}
      {showEmail && safeEmail ? (
        <TSpan onPress={fieldPress('email')}>{safeEmail}</TSpan>
      ) : null}
    </>
  );

  const renderPhoneAddressSpans = () => (
    <>
      {showPhone && safePhone ? (
        <TSpan onPress={fieldPress('phone')}>{safePhone}</TSpan>
      ) : null}
      {showPhone && showAddress && safePhone && safeAddress ? (
        <TSpan>{'  |  '}</TSpan>
      ) : null}
      {showAddress && safeAddress ? (
        <TSpan onPress={fieldPress('address')}>{safeAddress}</TSpan>
      ) : null}
    </>
  );

  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const resolvedLogo = normalizeLogoUri(logoUri);

  return (
    <View style={styles.root}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {/* TOP BUSINESS NAME (Right Side) */}
        {showTitle && (
          <SvgText
            x="95"
            y="9.5"
            fontSize="4.2"
            fontWeight="bold"
            textAnchor="end"
            fill={SECONDARY_TITLE_LAYOUTS.has(layout) ? secondary : accent}
            onPress={fieldPress('brandTitle')}
          >
            {safeTitle}
          </SvgText>
        )}

        {/* 1. RED CORNER RIBBON */}
        {layout === 'business-red-diagonal' && (
          <G>
            <G pointerEvents="none">
              <Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.4" />
              <Polygon points="0,80 18,100 11,100 0,88" fill={accent} />
              <Polygon points="100,80 82,100 89,100 100,88" fill={accent} />
              <Rect x="0" y="92" width="100" height="8" fill={secondary} />
              <Line x1="57" y1="93.5" x2="57" y2="98.5" stroke="#FFFFFF" strokeWidth="0.35" />
            </G>
            <SvgText
              x="32"
              y="96.9"
              fontSize="2.7"
              textAnchor="middle"
              fill="#FFFFFF"
              onPress={fieldPress('email')}
            >
              {emailText}
            </SvgText>
            <SvgText
              x="75"
              y="96.9"
              fontSize="2.7"
              textAnchor="middle"
              fill="#FFFFFF"
              onPress={fieldPress('phone')}
            >
              {phoneText}
            </SvgText>
          </G>
        )}

        {/* 2. RED CONTACT STRIP */}
        {layout === 'business-modern-04' && (
          <G>
            <G pointerEvents="none">
              <Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="#374151" strokeWidth="0.5" />
              <Polygon points="1.5,1.5 22,1.5 19,3.5 3.5,3.5 3.5,24 1.5,27" fill={accent} />
              <Polygon points="98.5,1.5 78,1.5 81,3.5 96.5,3.5 96.5,24 98.5,27" fill={accent} />
              <Polygon points="0,82 18,100 0,100" fill={accent} />
              <Polygon points="100,82 82,100 100,100" fill={accent} />
              <Rect x="12" y="91.5" width="76" height="8.5" fill={secondary} />
            </G>
            <SvgText
              x="34"
              y="96.8"
              fontSize="2.8"
              fontWeight="bold"
              textAnchor="middle"
              fill="#FFFFFF"
              onPress={fieldPress('phone')}
            >
              {phoneText}
            </SvgText>
            <SvgText
              x="68"
              y="96.8"
              fontSize="2.8"
              fontWeight="bold"
              textAnchor="middle"
              fill="#FFFFFF"
              onPress={fieldPress('address')}
            >
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 3. YELLOW BLUE CURVE */}
        {layout === 'business-yellow-blue-footer' && (
          <G>
            <G pointerEvents="none">
              <Path d="M0,81 Q26,75 50,86 Q76,94 100,79 L100,100 L0,100 Z" fill="#FBBF24" />
              <Path d="M0,86 Q28,82 54,90 Q80,96 100,85 L100,93 Q75,98 48,92 Q22,88 0,94 Z" fill={accent} />
              <Path d="M0,93 Q26,88 52,93 Q78,97 100,90 L100,100 L0,100 Z" fill={secondary} />
            </G>
            <SvgText x="34" y="91.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="64" y="91.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
          </G>
        )}

        {/* 4. GREEN RED RIBBON */}
        {layout === 'business-green-red-footer' && (
          <G>
            <G pointerEvents="none">
              <Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.4" />
              <Polygon points="0,78 16,95 16,100 0,83" fill={accent} />
              <Polygon points="100,78 84,95 84,100 100,83" fill={accent} />
              <Polygon points="0,85 16,100 0,100" fill={secondary} />
              <Polygon points="100,85 84,100 100,100" fill={secondary} />
              <Polygon points="11,87 89,87 84,93.5 16,93.5" fill={accent} />
              <Rect x="16" y="93.5" width="68" height="6.5" fill={secondary} />
            </G>
            <SvgText x="50" y="91.5" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneAddressSpans()}
            </SvgText>
          </G>
        )}

        {/* 5. ORANGE CHARCOAL SPLIT */}
        {layout === 'business-gold-footer' && (
          <G>
            <G pointerEvents="none">
              <Polyline points="35,14 95,14 95,38" fill="none" stroke={accent} strokeWidth="0.45" />
              <Polyline points="5,62 5,86 38,86" fill="none" stroke={accent} strokeWidth="0.45" />
              <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
              <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
              <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
              <Rect x="97.5" y="81" width="2.5" height="19" fill={accent} />
            </G>
            <SvgText x="19" y="95.4" fontSize="3.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="72" y="91.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="72" y="98.1" fontSize="2.5" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 6. BLUE ORANGE TAB */}
        {layout === 'business-blue-contact' && (
          <G>
            <G pointerEvents="none">
              <Polygon points="0,0 24,0 18,4 3,4 3,24 0,28" fill={accent} />
              <Polygon points="100,0 76,0 82,4 97,4 97,24 100,28" fill={accent} />
              <Rect x="0" y="86" width="100" height="3" fill="#1E3A8A" />
              <Polygon points="37,83 63,83 66,89 34,89" fill={accent} />
              <Rect x="0" y="89" width="100" height="5.5" fill={secondary} />
              <Rect x="0" y="94.5" width="100" height="5.5" fill="#F1F5F9" />
            </G>
            <SvgText x="50" y="87" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="50" y="92.8" fontSize="2.5" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#1E293B" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 7. NAVY GREEN SLANT */}
        {layout === 'business-modern-09' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="21" width="28" height="1.2" fill={secondary} />
              <Rect x="0" y="22.2" width="27" height="1.2" fill={accent} />
              <Rect x="34" y="16" width="66" height="1.2" fill={secondary} />
              <Rect x="33" y="17.2" width="67" height="1.2" fill={accent} />
              <Polygon points="0,87 35,87 30,94 0,94" fill={secondary} />
              <Polygon points="48,87 100,87 100,94 43,94" fill={secondary} />
              <Rect x="0" y="94" width="100" height="6" fill={accent} />
            </G>
            <SvgText x="16" y="91.6" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="74" y="91.6" fontSize="2.5" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.1" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 8. RED BLUE DIAGONAL */}
        {layout === 'business-modern-10' && (
          <G>
            <G pointerEvents="none">
              <Polyline points="70,19 96,19 96,42" fill="none" stroke={accent} strokeWidth="0.45" />
              <Polyline points="4,60 4,84 26,84" fill="none" stroke={accent} strokeWidth="0.45" />
              <Rect x="0" y="88" width="100" height="6" fill={secondary} />
              <Polygon points="43,88 47,88 43,94 39,94" fill="#FFFFFF" />
              <Polygon points="48,88 51,88 47,94 44,94" fill={accent} />
              <Polygon points="52,88 54,88 50,94 48,94" fill="#FFFFFF" />
              <Rect x="0" y="94" width="100" height="6" fill={accent} />
            </G>
            <SvgText x="21" y="92" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="76" y="92" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 9. PINK DARK PILL */}
        {layout === 'business-black-contact' && (
          <G>
            <G pointerEvents="none">
              <Rect x="4" y="89" width="29" height="6.5" rx="3.2" fill={accent} />
              <Rect x="39" y="88.5" width="61" height="8" rx="4" fill={secondary} />
              <Circle cx="39" cy="92.5" r="3" fill="#FFFFFF" stroke={secondary} strokeWidth="0.7" />
            </G>
            <SvgText x="18.5" y="93.3" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="62" y="93.3" fontSize="2.1" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="89" y="93.3" fontSize="2.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 10. BLUE GOLD CHEVRON */}
        {layout === 'business-teal-geometric' && (
          <G>
            <G pointerEvents="none">
              <Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.45" />
              <Polygon points="0,85 24,85 30,90 0,90" fill={accent} />
              <Rect x="0" y="88.5" width="100" height="6.5" fill={secondary} />
              <Polygon points="69,87.5 100,87.5 100,96 69,96 65,91.7" fill="#FFFFFF" stroke={accent} strokeWidth="0.8" />
              <Rect x="0" y="95" width="100" height="5" fill="#FDE68A" />
            </G>
            <SvgText x="41" y="92.7" fontSize="2.5" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="85" y="92.7" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#0F172A" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#0F172A" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 11. TEAL DARK WAVE */}
        {layout === 'business-teal-wave' && (
          <G>
            <G pointerEvents="none">
              <Path d="M0,88 Q50,80 100,88 L100,100 L0,100 Z" fill={accent} />
              <Path d="M0,93 Q50,87 100,93 L100,100 L0,100 Z" fill={secondary} />
            </G>
            <SvgText x="50" y="91" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 12. PURPLE GOLD STRIP */}
        {layout === 'business-purple-gold' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="88" width="100" height="6" fill={secondary} />
              <Rect x="0" y="94" width="100" height="6" fill={accent} />
            </G>
            <SvgText x="50" y="92" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 13. CYAN NAVY SLANT */}
        {layout === 'business-cyan-navy' && (
          <G>
            <G pointerEvents="none">
              <Polygon points="0,88 38,88 33,95 0,95" fill={accent} />
              <Polygon points="40,88 100,88 100,95 35,95" fill={secondary} />
              <Rect x="0" y="95" width="100" height="5" fill={accent} />
            </G>
            <SvgText x="17" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="68" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 14. MAROON GOLD BORDER */}
        {layout === 'business-maroon-gold' && (
          <G>
            <G pointerEvents="none">
              <Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke={accent} strokeWidth="0.6" />
              <Rect x="0" y="88" width="100" height="12" fill={secondary} />
              <Line x1="0" y1="88" x2="100" y2="88" stroke={accent} strokeWidth="1" />
            </G>
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FDE68A" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 15. INDIGO CORAL BAR */}
        {layout === 'business-indigo-coral' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="89" width="100" height="5.5" fill={accent} />
              <Rect x="0" y="94.5" width="100" height="5.5" fill={secondary} />
            </G>
            <SvgText x="25" y="92.7" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="72" y="92.7" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 16. EMERALD DARK PILL */}
        {layout === 'business-emerald-pill' && (
          <G>
            <G pointerEvents="none">
              <Rect x="3" y="88" width="94" height="10" rx="5" fill={secondary} />
              <Rect x="3" y="88" width="32" height="10" rx="5" fill={accent} />
            </G>
            <SvgText x="19" y="94" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="65" y="92.3" fontSize="2.2" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="65" y="95.7" fontSize="2.2" fontWeight="bold" textAnchor="middle" fill="#A7F3D0" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 17. AMBER CHARCOAL CURVE */}
        {layout === 'business-amber-curve' && (
          <G>
            <G pointerEvents="none">
              <Path d="M0,90 Q30,82 60,90 Q85,96 100,88 L100,100 L0,100 Z" fill={accent} />
              <Path d="M0,94 Q35,89 70,94 Q88,97 100,92 L100,100 L0,100 Z" fill={secondary} />
            </G>
            <SvgText x="50" y="92" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827">
              {renderPhoneAddressSpans()}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
          </G>
        )}

        {/* 18. ROSE SLATE DIAGONAL */}
        {layout === 'business-rose-diagonal' && (
          <G>
            <G pointerEvents="none">
              <Polygon points="0,80 14,100 0,100" fill={accent} />
              <Polygon points="100,80 86,100 100,100" fill={accent} />
              <Rect x="10" y="89" width="80" height="5.5" fill={secondary} />
              <Rect x="14" y="94.5" width="72" height="5.5" fill={accent} />
            </G>
            <SvgText x="50" y="92.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneAddressSpans()}
            </SvgText>
          </G>
        )}

        {/* 19. SKY INDIGO TAB */}
        {layout === 'business-sky-tab' && (
          <G>
            <G pointerEvents="none">
              <Polygon points="32,84 68,84 72,89 28,89" fill={accent} />
              <Rect x="0" y="89" width="100" height="6" fill={secondary} />
              <Rect x="0" y="95" width="100" height="5" fill="#E0F2FE" />
            </G>
            <SvgText x="50" y="87.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="50" y="93" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 20. BRONZE DARK RIBBON */}
        {layout === 'business-bronze-ribbon' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="88" width="100" height="12" fill={secondary} />
              <Polygon points="0,88 22,88 18,100 0,100" fill={accent} />
              <Polygon points="100,88 78,88 82,100 100,100" fill={accent} />
            </G>
            <SvgText x="50" y="93" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#FDE68A" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 21. VIOLET SILVER BAR */}
        {layout === 'business-violet-silver' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="88" width="100" height="6.5" fill={secondary} />
              <Rect x="0" y="94.5" width="100" height="5.5" fill="#F3F4F6" />
            </G>
            <SvgText x="50" y="92.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary} onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 22. FOREST LIME SLANT */}
        {layout === 'business-forest-lime' && (
          <G>
            <G pointerEvents="none">
              <Polygon points="0,88 45,88 40,95 0,95" fill={secondary} />
              <Polygon points="47,88 100,88 100,95 42,95" fill={accent} />
              <Rect x="0" y="95" width="100" height="5" fill={secondary} />
            </G>
            <SvgText x="20" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="72" y="92.5" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#14532D" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 23. STEEL ORANGE SPLIT */}
        {layout === 'business-steel-orange' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="88" width="50" height="7" fill={accent} />
              <Rect x="50" y="88" width="50" height="7" fill={secondary} />
              <Rect x="0" y="95" width="100" height="5" fill="#F1F5F9" />
            </G>
            <SvgText x="25" y="92.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="75" y="92.5" fontSize="2.3" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary} onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 24. CRIMSON GOLD CHEVRON */}
        {layout === 'business-crimson-chevron' && (
          <G>
            <G pointerEvents="none">
              <Rect x="0" y="88" width="100" height="7" fill={secondary} />
              <Polygon points="68,88 100,88 100,95 68,95 63,91.5" fill={accent} />
              <Rect x="0" y="95" width="100" height="5" fill="#FEF2F2" />
            </G>
            <SvgText x="32" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF" onPress={fieldPress('email')}>
              {emailText}
            </SvgText>
            <SvgText x="84" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827" onPress={fieldPress('phone')}>
              {phoneText}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary} onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}

        {/* 25. MIDNIGHT TEAL BOX */}
        {layout === 'business-midnight-teal' && (
          <G>
            <G pointerEvents="none">
              <Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.5" />
              <Rect x="0" y="87" width="100" height="13" fill={secondary} />
              <Rect x="0" y="87" width="100" height="1.5" fill={accent} />
            </G>
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {renderPhoneEmailSpans()}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={accent} onPress={fieldPress('address')}>
              {addressText}
            </SvgText>
          </G>
        )}
      </Svg>

      {/* BUSINESS LOGO: business logo if available, bundled IIQT logo if no URL, empty spot if the URL fails */}
      {!resolvedLogo ? (
        <Image
          source={require('../android/app/src/main/res/drawable/logo.jpeg')}
          style={styles.logo}
          resizeMode="contain"
        />
      ) : failedLogo === resolvedLogo ? null : (
        <Image
          key={resolvedLogo}
          source={{ uri: resolvedLogo }}
          style={styles.logo}
          resizeMode="contain"
          fadeDuration={0}
          onError={event => {
            console.warn('Business logo failed to load:', resolvedLogo, event?.nativeEvent);
            setFailedLogo(resolvedLogo);
          }}
        />
      )}
    </View>
  );
}

export default ArtisticFrameCanvas;