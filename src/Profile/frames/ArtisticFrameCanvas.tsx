import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import type { BusinessFrame } from './types';

type Props = {
  frame: BusinessFrame;
  posterUri?: string | null;
  isThumbnail?: boolean;
};

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  duoInsetCard: {
    position: 'absolute',
    right: '7%',
    bottom: '20%',
    width: '28%',
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 0,
    overflow: 'hidden',
    transform: [{ rotate: '-7deg' }],
    elevation: 4,
  },
  duoInsetImage: {
    width: '100%',
    height: '100%',
  },
  duoInsetPlaceholder: {
    flex: 1,
    opacity: 0.35,
  },
});

// Outer 100x100 bounding path for SVG evenodd cutout masks
const OUTER = 'M0,0 H100 V100 H0 Z';

export function ArtisticFrameCanvas({ frame, posterUri, isThumbnail = false }: Props) {
  const layout = frame.artisticLayout;
  if (!layout) {
    return null;
  }

  const { primary, secondary, accent, variant } = frame;
  const matFill = variant === 'dark' ? primary : secondary || primary;
  const strokeAccent = accent || '#7C3AED';
  const subStroke = variant === 'dark' ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.16)';

  return (
    <View style={styles.overlayRoot} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`grad-${frame.id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={matFill} stopOpacity={isThumbnail ? '0.94' : '0.92'} />
            <Stop offset="100%" stopColor={primary} stopOpacity={isThumbnail ? '0.96' : '0.94'} />
          </LinearGradient>
        </Defs>

        {/* 1. POLAROID TILT — Instant photo mat + masking tape + offset back card */}
        {layout === 'polaroid-tilt' && (
          <G>
            <Path
              d={`${OUTER} M15,16 L85,13 L87,74 L17,77 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Polygon points="15,16 85,13 87,74 17,77" fill="none" stroke="none" strokeWidth="1.4" />
            {/* Top masking tape strips */}
            <Polygon points="41,9 59,8 60,15 42,16" fill={strokeAccent} opacity="0.85" />
            <Circle cx="20" cy="83" r="2.2" fill={strokeAccent} />
            <Circle cx="80" cy="81" r="1.5" fill={strokeAccent} opacity="0.6" />
            <Line x1="25" y1="83" x2="68" y2="82" stroke={strokeAccent} strokeWidth="0.9" strokeDasharray="2,2" />
          </G>
        )}

        {/* 2. ROYAL JHAROKHA — Cusped Mughal palace arch + hanging lamps + pillars */}
        {layout === 'royal-jharokha' && (
          <G>
            <Path
              d={`${OUTER} M14,82 V38 C14,26 28,22 36,16 C43,11 47,8 50,6 C53,8 57,11 64,16 C72,22 86,26 86,38 V82 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path
              d="M14,82 V38 C14,26 28,22 36,16 C43,11 47,8 50,6 C53,8 57,11 64,16 C72,22 86,26 86,38 V82 Z"
              fill="none" stroke="none"
              strokeWidth="1.6"
            />
            {/* Hanging temple bell motifs */}
            <Line x1="22" y1="0" x2="22" y2="15" stroke={strokeAccent} strokeWidth="0.9" />
            <Circle cx="22" cy="17" r="2.4" fill={strokeAccent} />
            <Line x1="78" y1="0" x2="78" y2="15" stroke={strokeAccent} strokeWidth="0.9" />
            <Circle cx="78" cy="17" r="2.4" fill={strokeAccent} />
            <Rect x="10" y="82" width="80" height="3" rx="1.5" fill={strokeAccent} />
          </G>
        )}

        {/* 3. CIRCLE MEDALLION — Circular portrait cutout + mandala dot ring + corner rays */}
        {layout === 'circle-medallion' && (
          <G>
            <Path
              d={`${OUTER} M50,14 A34,34 0 1,0 50,82 A34,34 0 1,0 50,14 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Circle cx="50" cy="48" r="34.5" fill="none" stroke="none" strokeWidth="1.6" />
            <Circle cx="50" cy="48" r="38" fill="none" stroke="none" strokeWidth="0.8" strokeDasharray="1.8,2.6" />
            <Polygon points="6,6 18,6 6,18" fill={strokeAccent} opacity="0.8" />
            <Polygon points="94,6 82,6 94,18" fill={strokeAccent} opacity="0.8" />
          </G>
        )}

        {/* 4. HEXAGON PRISM — Geometric honeycomb photo cutout + floating shards */}
        {layout === 'hexagon-prism' && (
          <G>
            <Path
              d={`${OUTER} M50,10 L86,28 L86,68 L50,86 L14,68 L14,28 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Polygon
              points="50,10 86,28 86,68 50,86 14,68 14,28"
              fill="none" stroke="none"
              strokeWidth="1.8"
            />
            <Polygon points="8,14 18,9 15,20" fill={strokeAccent} opacity="0.75" />
            <Polygon points="92,82 82,87 85,76" fill={strokeAccent} opacity="0.75" />
          </G>
        )}

        {/* 5. FILMSTRIP CINEMA — 35mm sprocket rails + cinema aperture cutout */}
        {layout === 'filmstrip-cinema' && (
          <G>
            <Path
              d={`${OUTER} M16,14 H84 V82 H16 Z`}
              fill="#111827"
              fillRule="evenodd"
              opacity="0.93"
            />
            <Rect x="16" y="14" width="68" height="68" fill="none" stroke="none" strokeWidth="1.2" />
            {[10, 22, 34, 46, 58, 70, 82].map(yPos => (
              <G key={yPos}>
                <Rect x="5" y={yPos} width="6" height="6" rx="1.2" fill="#F8FAFC" opacity="0.88" />
                <Rect x="89" y={yPos} width="6" height="6" rx="1.2" fill="#F8FAFC" opacity="0.88" />
              </G>
            ))}
          </G>
        )}

        {/* 6. DIAGONAL MAGAZINE — Asymmetric editorial slash header & corner blocks */}
        {layout === 'diagonal-magazine' && (
          <G>
            <Polygon points="0,0 100,0 100,14 0,24" fill={matFill} />
            <Polygon points="0,22 100,12 100,14.2 0,24.2" fill={strokeAccent} />
            <Polygon points="0,84 100,74 100,100 0,100" fill={matFill} />
            <Polygon points="0,84 100,74 100,76.2 0,86.2" fill={strokeAccent} />
            <Circle cx="84" cy="20" r="6.5" fill={strokeAccent} />
            <Circle cx="84" cy="20" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="0.7" />
          </G>
        )}

        {/* 7. BOTANICAL ARCH — Rounded terracotta arch + stylized corner foliage */}
        {layout === 'botanical-arch' && (
          <G>
            <Path
              d={`${OUTER} M16,83 V42 A34,32 0 0,1 84,42 V83 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path d="M16,83 V42 A34,32 0 0,1 84,42 V83 Z" fill="none" stroke="none" strokeWidth="1.4" />
            {/* Stylized botanical leaves top-left & bottom-right */}
            <Path d="M6,26 C6,14 18,12 24,18 C18,24 10,26 6,26 Z" fill={strokeAccent} opacity="0.85" />
            <Path d="M12,14 C16,5 28,6 30,13 C23,17 15,17 12,14 Z" fill={strokeAccent} opacity="0.65" />
            <Path d="M94,76 C94,86 82,88 76,82 C82,76 90,76 94,76 Z" fill={strokeAccent} opacity="0.85" />
          </G>
        )}

        {/* 8. SPLIT DUO COLLAGE — Editorial offset photo frame + secondary mini inset */}
        {layout === 'split-duo-collage' && (
          <G>
            <Path
              d={`${OUTER} M10,15 H76 V78 H10 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Rect x="10" y="15" width="66" height="63" fill="none" stroke="none" strokeWidth="1.5" />
            <Rect x="79" y="15" width="12" height="36" rx="3" fill={strokeAccent} opacity="0.85" />
            <Circle cx="85" cy="59" r="3.5" fill={strokeAccent} />
          </G>
        )}

        {/* 9. SCALLOP POSTCARD — Perforated postage-stamp edge & airmail postmark */}
        {layout === 'scallop-postcard' && (
          <G>
            <Path
              d={`${OUTER} M13,15 H87 V81 H13 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Rect x="13" y="15" width="74" height="66" fill="none" stroke="none" strokeWidth="1.3" strokeDasharray="3,2" />
            {[15, 30, 45, 60, 75, 85].map(p => (
              <G key={p}>
                <Circle cx={p} cy="0" r="3" fill={strokeAccent} opacity="0.45" />
                <Circle cx={p} cy="100" r="3" fill={strokeAccent} opacity="0.45" />
              </G>
            ))}
            {/* Postmark stamp seal */}
            <Circle cx="80" cy="24" r="6.5" fill="none" stroke="none" strokeWidth="1" />
            <Path d="M62,22 Q66,19 70,22 T78,22" fill="none" stroke="none" strokeWidth="0.9" />
            <Path d="M62,26 Q66,23 70,26 T78,26" fill="none" stroke="none" strokeWidth="0.9" />
          </G>
        )}

        {/* 10. DIAMOND SPOTLIGHT — Rotated rhombus cutout + Art-Deco corner fans */}
        {layout === 'diamond-spotlight' && (
          <G>
            <Path
              d={`${OUTER} M50,8 L90,48 L50,88 L10,48 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Polygon points="50,8 90,48 50,88 10,48" fill="none" stroke="none" strokeWidth="1.7" />
            <PolylineFan x={8} y={10} color={strokeAccent} />
            <PolylineFan x={92} y={10} color={strokeAccent} flipX />
          </G>
        )}

        {/* 11. WAVE HORIZON — Flowing ocean wave header & dual wave footer */}
        {layout === 'wave-horizon' && (
          <G>
            <Path d="M0,0 H100 V16 Q75,26 50,16 T0,18 Z" fill={matFill} />
            <Path d="M0,18 Q25,8 50,18 T100,16" fill="none" stroke="none" strokeWidth="1.6" />
            <Path d="M0,80 Q25,70 50,80 T100,78 V100 H0 Z" fill={matFill} />
            <Path d="M0,80 Q25,70 50,80 T100,78" fill="none" stroke="none" strokeWidth="1.8" />
            <Circle cx="86" cy="27" r="2.6" fill={strokeAccent} opacity="0.7" />
            <Circle cx="91" cy="34" r="1.6" fill={strokeAccent} opacity="0.5" />
          </G>
        )}

        {/* 12. SHIELD CREST — Award shield cutout + top star emblem */}
        {layout === 'shield-crest' && (
          <G>
            <Path
              d={`${OUTER} M16,16 H84 V52 C84,70 66,80 50,87 C34,80 16,70 16,52 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path
              d="M16,16 H84 V52 C84,70 66,80 50,87 C34,80 16,70 16,52 Z"
              fill="none" stroke="none"
              strokeWidth="1.8"
            />
            <Polygon points="50,4 52.5,9 58,9.5 54,13 55,18.5 50,15.5 45,18.5 46,13 42,9.5 47.5,9" fill={strokeAccent} />
          </G>
        )}

        {/* 13. TICKET STUB — Notched VIP event ticket cutout + dashed tear line */}
        {layout === 'ticket-stub' && (
          <G>
            <Path
              d={`${OUTER} M12,18 A6,6 0 0,0 18,12 H82 A6,6 0 0,0 88,18 V44 A5,5 0 0,0 88,54 V78 A6,6 0 0,0 82,84 H18 A6,6 0 0,0 12,78 V54 A5,5 0 0,0 12,44 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path
              d="M12,18 A6,6 0 0,0 18,12 H82 A6,6 0 0,0 88,18 V44 A5,5 0 0,0 88,54 V78 A6,6 0 0,0 82,84 H18 A6,6 0 0,0 12,78 V54 A5,5 0 0,0 12,44 Z"
              fill="none" stroke="none"
              strokeWidth="1.5"
            />
            <Line x1="16" y1="76" x2="84" y2="76" stroke={strokeAccent} strokeWidth="0.9" strokeDasharray="2.5,2" />
          </G>
        )}

        {/* 14. TORN PAPER ART — Jagged scrapbook collage top & bottom edges */}
        {layout === 'torn-paper-art' && (
          <G>
            <Polygon
              points="0,0 100,0 100,17 91,14 83,19 74,15 64,20 53,15 43,19 32,14 21,19 11,15 0,18"
              fill={matFill}
            />
            <Path
              d="M0,18 L11,15 L21,19 L32,14 L43,19 L53,15 L64,20 L74,15 L83,19 L91,14 L100,17"
              fill="none" stroke="none"
              strokeWidth="1.3"
            />
            <Polygon
              points="0,81 10,84 22,79 34,84 46,78 58,84 70,79 81,84 91,79 100,83 100,100 0,100"
              fill={matFill}
            />
            <Path
              d="M0,81 L10,84 L22,79 L34,84 L46,78 L58,84 L70,79 L81,84 L91,79 L100,83"
              fill="none" stroke="none"
              strokeWidth="1.3"
            />
          </G>
        )}

        {/* 15. MANDALA CORNER — Quarter-mandala concentric petal rings + inner frame */}
        {layout === 'mandala-corner' && (
          <G>
            <Path d={`${OUTER} M11,13 H89 V83 H11 Z`} fill={`url(#grad-${frame.id})`} fillRule="evenodd" />
            {[10, 16, 22].map(rad => (
              <G key={rad}>
                <Circle cx="11" cy="13" r={rad} fill="none" stroke="none" strokeWidth="0.9" strokeDasharray="2,1.5" />
                <Circle cx="89" cy="83" r={rad} fill="none" stroke="none" strokeWidth="0.9" strokeDasharray="2,1.5" />
              </G>
            ))}
            <Rect x="11" y="13" width="78" height="70" fill="none" stroke="none" strokeWidth="1.4" />
          </G>
        )}

        {/* 16. OVAL CAMEO — Classic vertical portrait cameo locket + pearl dots */}
        {layout === 'oval-cameo' && (
          <G>
            <Path
              d={`${OUTER} M50,11 A32,37 0 1,0 50,85 A32,37 0 1,0 50,11 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path d="M50,11 A32,37 0 1,0 50,85 A32,37 0 1,0 50,11 Z" fill="none" stroke="none" strokeWidth="1.6" />
            <Path d="M50,8 A35,40 0 1,0 50,88 A35,40 0 1,0 50,8 Z" fill="none" stroke="none" strokeWidth="1.2" strokeDasharray="1.5,2.5" />
          </G>
        )}

        {/* 17. NEON CYBER HUD — Sci-fi viewfinder brackets, crosshair ticks & telemetry bar */}
        {layout === 'neon-cyber-hud' && (
          <G>
            <Path d={`${OUTER} M10,16 L18,10 H82 L90,16 V78 L82,84 H18 L10,78 Z`} fill={matFill} fillRule="evenodd" opacity="0.9" />
            <Path d="M10,28 V16 L18,10 H32" fill="none" stroke="none" strokeWidth="2" />
            <Path d="M68,10 H82 L90,16 V28" fill="none" stroke="none" strokeWidth="2" />
            <Path d="M10,66 V78 L18,84 H32" fill="none" stroke="none" strokeWidth="2" />
            <Path d="M68,84 H82 L90,78 V66" fill="none" stroke="none" strokeWidth="2" />
            <Circle cx="84" cy="17" r="2" fill="#EF4444" />
            <Line x1="46" y1="10" x2="54" y2="10" stroke={strokeAccent} strokeWidth="1.5" />
          </G>
        )}

        {/* 18. SUNBURST HALO — Radiant sunbeams + rounded square gallery window */}
        {layout === 'sunburst-halo' && (
          <G>
            <Path d={`${OUTER} M15,18 H85 V80 H15 Z`} fill={`url(#grad-${frame.id})`} fillRule="evenodd" />
            {[0, 30, 60, 90, 120, 150, 180].map(deg => {
              const rad = (deg * Math.PI) / 180;
              const x2 = 50 + Math.cos(rad) * 46;
              const y2 = 18 - Math.sin(rad) * 16;
              return <Line key={deg} x1="50" y1="18" x2={x2} y2={y2} stroke={strokeAccent} strokeWidth="0.9" opacity="0.7" />;
            })}
            <Rect x="15" y="18" width="70" height="62" rx="6" fill="none" stroke="none" strokeWidth="1.6" />
          </G>
        )}

        {/* 19. RIBBON SCROLL — Swallowtail 3D top & bottom scroll banners + confetti */}
        {layout === 'ribbon-scroll' && (
          <G>
            <Path d={`${OUTER} M12,18 H88 V80 H12 Z`} fill={`url(#grad-${frame.id})`} fillRule="evenodd" />
            <Polygon points="14,5 86,5 81,11 86,17 14,17 19,11" fill={strokeAccent} />
            <Rect x="12" y="18" width="76" height="62" fill="none" stroke="none" strokeWidth="1.3" />
            <Circle cx="9" cy="30" r="1.8" fill={strokeAccent} />
            <Circle cx="91" cy="65" r="2" fill={strokeAccent} />
          </G>
        )}

        {/* 20. TRIPTYCH WINDOW — 3-panel arched architectural gallery mullions */}
        {layout === 'triptych-window' && (
          <G>
            <Path
              d={`${OUTER} M9,80 V30 A12,12 0 0,1 33,30 V80 Z M38,80 V24 A12,12 0 0,1 62,24 V80 Z M67,80 V30 A12,12 0 0,1 91,30 V80 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path d="M9,80 V30 A12,12 0 0,1 33,30 V80 Z" fill="none" stroke="none" strokeWidth="1.3" />
            <Path d="M38,80 V24 A12,12 0 0,1 62,24 V80 Z" fill="none" stroke="none" strokeWidth="1.5" />
            <Path d="M67,80 V30 A12,12 0 0,1 91,30 V80 Z" fill="none" stroke="none" strokeWidth="1.3" />
          </G>
        )}

        {/* 21. HEART CELEBRATION — Sculpted heart cameo cutout + floating mini sparkles */}
        {layout === 'heart-celebration' && (
          <G>
            <Path
              d={`${OUTER} M50,82 C50,82 12,58 12,33 C12,20 23,12 34,12 C42,12 47,17 50,22 C53,17 58,12 66,12 C77,12 88,20 88,33 C88,58 50,82 50,82 Z`}
              fill={`url(#grad-${frame.id})`}
              fillRule="evenodd"
            />
            <Path
              d="M50,82 C50,82 12,58 12,33 C12,20 23,12 34,12 C42,12 47,17 50,22 C53,17 58,12 66,12 C77,12 88,20 88,33 C88,58 50,82 50,82 Z"
              fill="none" stroke="none"
              strokeWidth="1.6"
            />
            <Circle cx="14" cy="14" r="2" fill={strokeAccent} opacity="0.7" />
            <Circle cx="87" cy="15" r="2.4" fill={strokeAccent} opacity="0.7" />
          </G>
        )}

        {/* 22. RETRO BROWSER — Studio window header bar + traffic dots + card cutout */}
        {layout === 'retro-browser' && (
          <G>
            <Path d={`${OUTER} M10,22 H90 V81 H10 Z`} fill={`url(#grad-${frame.id})`} fillRule="evenodd" />
            <Rect x="10" y="10" width="80" height="12" rx="3" fill={strokeAccent} />
            <Circle cx="16" cy="16" r="2" fill="#FCA5A5" />
            <Circle cx="22" cy="16" r="2" fill="#FDE047" />
            <Circle cx="28" cy="16" r="2" fill="#86EFAC" />
            <Rect x="35" y="13.5" width="48" height="5" rx="2.5" fill="#FFFFFF" opacity="0.85" />
            <Rect x="10" y="22" width="80" height="59" fill="none" stroke="none" strokeWidth="1.5" />
            <Line x1="10" y1="83" x2="90" y2="83" stroke={subStroke} strokeWidth="1" />
          </G>
        )}
      </Svg>

      {/* Secondary mini collage photo card for split-duo-collage */}
      {layout === 'split-duo-collage' && (
        <View
          style={[
            styles.duoInsetCard,
            {
              borderColor: strokeAccent,
              backgroundColor: primary,
            },
          ]}
        >
          {posterUri ? (
            <Image source={{ uri: posterUri }} style={styles.duoInsetImage} resizeMode="cover" />
          ) : (
            <View style={[styles.duoInsetPlaceholder, { backgroundColor: strokeAccent }]} />
          )}
        </View>
      )}
    </View>
  );
}

function PolylineFan({ x, y, color, flipX = false }: { x: number; y: number; color: string; flipX?: boolean }) {
  const dir = flipX ? -1 : 1;
  return (
    <G>
      <Line x1={x} y1={y} x2={x + dir * 12} y2={y + 2} stroke={color} strokeWidth="0.9" />
      <Line x1={x} y1={y} x2={x + dir * 10} y2={y + 8} stroke={color} strokeWidth="0.9" />
      <Line x1={x} y1={y} x2={x + dir * 4} y2={y + 12} stroke={color} strokeWidth="0.9" />
    </G>
  );
}

export default ArtisticFrameCanvas;
