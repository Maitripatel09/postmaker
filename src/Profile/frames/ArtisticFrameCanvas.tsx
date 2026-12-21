import React from 'react';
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
} from 'react-native-svg';

import type { BusinessFrame } from './types';

type Props = {
  frame: BusinessFrame;
  posterUri?: string | null;
  isThumbnail?: boolean;
  phone?: string;
  email?: string;
  address?: string;
  brandTitle?: string;
  logoUri?: string | null;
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
    top: '2.5%',
    left: '3%',
    width: '16%',
    height: '13%',
    resizeMode: 'contain',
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
}: Props) {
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

  return (
    <View style={styles.root} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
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
            <SvgText x="32" y="96.9" fontSize="2.7" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="75" y="96.9" fontSize="2.7" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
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
            <SvgText x="34" y="96.8" fontSize="2.8" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="68" y="96.8" fontSize="2.8" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 3. YELLOW BLUE CURVE */}
        {layout === 'business-yellow-blue-footer' && (
          <G>
            <Path
              d="M0,81 Q26,75 50,86 Q76,94 100,79 L100,100 L0,100 Z"
              fill="#FBBF24"
            />
            <Path
              d="M0,86 Q28,82 54,90 Q80,96 100,85 L100,93 Q75,98 48,92 Q22,88 0,94 Z"
              fill={accent}
            />
            <Path
              d="M0,93 Q26,88 52,93 Q78,97 100,90 L100,100 L0,100 Z"
              fill={secondary}
            />
            <SvgText x="34" y="91.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827">
              {safePhone}
            </SvgText>
            <SvgText x="64" y="91.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827">
              {safeAddress}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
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
            <SvgText x="50" y="91.5" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneAddressJoin}
            </SvgText>
          </G>
        )}

        {/* 5. ORANGE CHARCOAL SPLIT */}
        {layout === 'business-gold-footer' && (
          <G>
            <Polyline points="35,14 95,14 95,38" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polyline points="5,62 5,86 38,86" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polygon points="0,88 45,88 36,100 0,100" fill={accent} />
            <Polygon points="47,88 98,88 98,93.5 43,93.5" fill={secondary} />
            <Polygon points="42,94.5 98,94.5 98,100 38,100" fill={secondary} />
            <Rect x="97.5" y="81" width="2.5" height="19" fill={accent} />
            <SvgText x="19" y="95.4" fontSize="3.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="72" y="91.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="72" y="98.1" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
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
            <SvgText x="50" y="87" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="50" y="92.8" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#1E293B">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 7. NAVY GREEN SLANT */}
        {layout === 'business-modern-09' && (
          <G>
            <Rect x="0" y="21" width="28" height="1.2" fill={secondary} />
            <Rect x="0" y="22.2" width="27" height="1.2" fill={accent} />
            <Rect x="34" y="16" width="66" height="1.2" fill={secondary} />
            <Rect x="33" y="17.2" width="67" height="1.2" fill={accent} />
            <Polygon points="0,87 35,87 30,94 0,94" fill={secondary} />
            <Polygon points="48,87 100,87 100,94 43,94" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="16" y="91.6" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="74" y="91.6" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.1" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 8. RED BLUE DIAGONAL */}
        {layout === 'business-modern-10' && (
          <G>
            <Polyline points="70,19 96,19 96,42" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polyline points="4,60 4,84 26,84" fill="none" stroke={accent} strokeWidth="0.45" />
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Polygon points="43,88 47,88 43,94 39,94" fill="#FFFFFF" />
            <Polygon points="48,88 51,88 47,94 44,94" fill={accent} />
            <Polygon points="52,88 54,88 50,94 48,94" fill="#FFFFFF" />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="21" y="92" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="76" y="92" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 9. PINK DARK PILL */}
        {layout === 'business-black-contact' && (
          <G>
            <Polyline points="26,5 95,5 95,85" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polyline points="5,26 5,92 34,92" fill="none" stroke={accent} strokeWidth="0.45" />
            <Polygon points="46,88 100,88 100,90 44,90" fill={accent} />
            <Rect x="4" y="89" width="29" height="6.5" rx="3.2" fill={accent} />
            <Rect x="39" y="88.5" width="61" height="8" rx="4" fill={secondary} />
            <Circle cx="39" cy="92.5" r="3" fill="#FFFFFF" stroke={secondary} strokeWidth="0.7" />
            <SvgText x="18.5" y="93.3" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="62" y="93.3" fontSize="2.1" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="89" y="93.3" fontSize="2.1" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 10. BLUE GOLD CHEVRON */}
        {layout === 'business-teal-geometric' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={secondary} strokeWidth="0.45" />
            <Polygon points="0,85 24,85 30,90 0,90" fill={accent} />
            <Rect x="0" y="88.5" width="100" height="6.5" fill={secondary} />
            <Polygon
              points="69,87.5 100,87.5 100,96 69,96 65,91.7"
              fill="#FFFFFF"
              stroke={accent}
              strokeWidth="0.8"
            />
            <Rect x="0" y="95" width="100" height="5" fill="#FDE68A" />
            <SvgText x="41" y="92.7" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="85" y="92.7" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#0F172A">
              {safePhone}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#0F172A">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 11. TEAL DARK WAVE */}
        {layout === 'business-teal-wave' && (
          <G>
            <Path d="M0,88 Q50,80 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,93 Q50,87 100,93 L100,100 L0,100 Z" fill={secondary} />
            <SvgText x="50" y="91" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 12. PURPLE GOLD STRIP */}
        {layout === 'business-purple-gold' && (
          <G>
            <Rect x="0" y="88" width="100" height="6" fill={secondary} />
            <Rect x="0" y="94" width="100" height="6" fill={accent} />
            <SvgText x="50" y="92" fontSize="2.5" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="98" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#111827">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 13. CYAN NAVY SLANT */}
        {layout === 'business-cyan-navy' && (
          <G>
            <Polygon points="0,88 38,88 33,95 0,95" fill={accent} />
            <Polygon points="40,88 100,88 100,95 35,95" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill={accent} />
            <SvgText x="17" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="68" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 14. MAROON GOLD BORDER */}
        {layout === 'business-maroon-gold' && (
          <G>
            <Rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke={accent} strokeWidth="0.6" />
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Line x1="0" y1="88" x2="100" y2="88" stroke={accent} strokeWidth="1" />
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FDE68A">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 15. INDIGO CORAL BAR */}
        {layout === 'business-indigo-coral' && (
          <G>
            <Rect x="0" y="89" width="100" height="5.5" fill={accent} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill={secondary} />
            <SvgText x="25" y="92.7" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="72" y="92.7" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 16. EMERALD DARK PILL */}
        {layout === 'business-emerald-pill' && (
          <G>
            <Rect x="3" y="88" width="94" height="10" rx="5" fill={secondary} />
            <Rect x="3" y="88" width="32" height="10" rx="5" fill={accent} />
            <SvgText x="19" y="94" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="65" y="92.3" fontSize="2.2" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="65" y="95.7" fontSize="2.2" fontWeight="bold" textAnchor="middle" fill="#A7F3D0">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 17. AMBER CHARCOAL CURVE */}
        {layout === 'business-amber-curve' && (
          <G>
            <Path d="M0,90 Q30,82 60,90 Q85,96 100,88 L100,100 L0,100 Z" fill={accent} />
            <Path d="M0,94 Q35,89 70,94 Q88,97 100,92 L100,100 L0,100 Z" fill={secondary} />
            <SvgText x="50" y="92" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827">
              {phoneAddressJoin}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
          </G>
        )}

        {/* 18. ROSE SLATE DIAGONAL */}
        {layout === 'business-rose-diagonal' && (
          <G>
            <Polygon points="0,80 14,100 0,100" fill={accent} />
            <Polygon points="100,80 86,100 100,100" fill={accent} />
            <Rect x="10" y="89" width="80" height="5.5" fill={secondary} />
            <Rect x="14" y="94.5" width="72" height="5.5" fill={accent} />
            <SvgText x="50" y="92.8" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneAddressJoin}
            </SvgText>
          </G>
        )}

        {/* 19. SKY INDIGO TAB */}
        {layout === 'business-sky-tab' && (
          <G>
            <Polygon points="32,84 68,84 72,89 28,89" fill={accent} />
            <Rect x="0" y="89" width="100" height="6" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill="#E0F2FE" />
            <SvgText x="50" y="87.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="50" y="93" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#0F172A">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 20. BRONZE DARK RIBBON */}
        {layout === 'business-bronze-ribbon' && (
          <G>
            <Rect x="0" y="88" width="100" height="12" fill={secondary} />
            <Polygon points="0,88 22,88 18,100 0,100" fill={accent} />
            <Polygon points="100,88 78,88 82,100 100,100" fill={accent} />
            <SvgText x="50" y="93" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#FDE68A">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 21. VIOLET SILVER BAR */}
        {layout === 'business-violet-silver' && (
          <G>
            <Rect x="0" y="88" width="100" height="6.5" fill={secondary} />
            <Rect x="0" y="94.5" width="100" height="5.5" fill="#F3F4F6" />
            <SvgText x="50" y="92.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="98.2" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 22. FOREST LIME SLANT */}
        {layout === 'business-forest-lime' && (
          <G>
            <Polygon points="0,88 45,88 40,95 0,95" fill={secondary} />
            <Polygon points="47,88 100,88 100,95 42,95" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill={secondary} />
            <SvgText x="20" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="72" y="92.5" fontSize="2.4" fontWeight="bold" textAnchor="middle" fill="#14532D">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 23. STEEL ORANGE SPLIT */}
        {layout === 'business-steel-orange' && (
          <G>
            <Rect x="0" y="88" width="50" height="7" fill={accent} />
            <Rect x="50" y="88" width="50" height="7" fill={secondary} />
            <Rect x="0" y="95" width="100" height="5" fill="#F1F5F9" />
            <SvgText x="25" y="92.5" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {safePhone}
            </SvgText>
            <SvgText x="75" y="92.5" fontSize="2.3" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 24. CRIMSON GOLD CHEVRON */}
        {layout === 'business-crimson-chevron' && (
          <G>
            <Rect x="0" y="88" width="100" height="7" fill={secondary} />
            <Polygon points="68,88 100,88 100,95 68,95 63,91.5" fill={accent} />
            <Rect x="0" y="95" width="100" height="5" fill="#FEF2F2" />
            <SvgText x="32" y="92.5" fontSize="2.4" textAnchor="middle" fill="#FFFFFF">
              {safeEmail}
            </SvgText>
            <SvgText x="84" y="92.5" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill="#111827">
              {safePhone}
            </SvgText>
            <SvgText x="50" y="98.4" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={secondary}>
              {safeAddress}
            </SvgText>
          </G>
        )}

        {/* 25. MIDNIGHT TEAL BOX */}
        {layout === 'business-midnight-teal' && (
          <G>
            <Rect x="2" y="2" width="96" height="96" fill="none" stroke={accent} strokeWidth="0.5" />
            <Rect x="0" y="87" width="100" height="13" fill={secondary} />
            <Rect x="0" y="87" width="100" height="1.5" fill={accent} />
            <SvgText x="50" y="93" fontSize="2.6" fontWeight="bold" textAnchor="middle" fill="#FFFFFF">
              {phoneEmailJoin}
            </SvgText>
            <SvgText x="50" y="97.8" fontSize="2.5" fontWeight="bold" textAnchor="middle" fill={accent}>
              {safeAddress}
            </SvgText>
          </G>
        )}
      </Svg>

      {/* IIQT DIGITAL CONTENT LOGO - ALWAYS LEFT SIDE */}
      {logoUri ? (
        <Image source={{ uri: logoUri }} style={styles.logo} />
      ) : (
        <Image
          source={require('../../Image/iiqt.png')}
          style={styles.logo}
        />
      )}
    </View>
  );
}

export default ArtisticFrameCanvas;
