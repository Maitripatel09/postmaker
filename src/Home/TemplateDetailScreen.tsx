// import React, { useEffect, useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   Pressable,
//   Image,
//   ScrollView,
//   Dimensions,
//   ActivityIndicator,
// } from 'react-native';
// import Video from 'react-native-video';
// import Icon from '@react-native-vector-icons/ionicons';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';

// import { useTheme, type ThemeColors } from '../theme/ThemeContext';
// import { type Template } from './templates';
// import { getSectionTemplates, getTemplateSearchText } from './sections';
// import {
//   FESTIVAL_CALENDAR,
//   getFestivalTemplates,
//   type Festival,
// } from './festivals';
// import {
//   fetchFestivalVideosByLanguage,
//   fetchTemplatesByLanguage,
//   type AppLanguage,
// } from '../Home/templateApi';

// const SCREEN_WIDTH = Dimensions.get('window').width;
// const CONTENT_WIDTH = SCREEN_WIDTH - 40;
// const RELATED_LIMIT = 9;
// const VIDEO_LIMIT = 9;
// const PURPLE = '#7C3AED';

// type MediaTab = 'image' | 'video';

// const LANGUAGES: AppLanguage[] = ['en', 'hi', 'gu'];

// // Menu ma language na naam
// const LANGUAGE_LABEL: Record<AppLanguage, string> = {
//   en: 'English',
//   hi: 'हिन्दी',
//   gu: 'ગુજરાતી',
// };

// function findTemplateFestival(template: Template): Festival | null {
//   const normalize = (value: string) =>
//     value.trim().toLowerCase().replace(/[’‘]/g, "'");

//   const categoryMatch = FESTIVAL_CALENDAR.find(
//     festival => normalize(festival.name) === normalize(template.category),
//   );
//   if (categoryMatch) {
//     return categoryMatch;
//   }

//   const text = getTemplateSearchText(template);

//   return (
//     FESTIVAL_CALENDAR.find(festival =>
//       festival.keywords.some(keyword => text.includes(keyword.toLowerCase())),
//     ) ?? null
//   );
// }

// function isVideoItem(template: Template): boolean {
//   return getSectionTemplates('video', [template]).length > 0;
// }

// type Props = {
//   template: Template;
//   onBack: () => void;
//   onUse: (template: Template) => void;
//   onOpenTemplate: (template: Template, list: Template[]) => void;
// };

// export default function TemplateDetailScreen({
//   template,
//   onBack,
//   onUse,
//   onOpenTemplate,
// }: Props) {
//   const { colors } = useTheme();
//   const insets = useSafeAreaInsets();

//   const [lang, setLang] = useState<AppLanguage>('en');
//   const [langTemplates, setLangTemplates] = useState<Template[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [relatedVideos, setRelatedVideos] = useState<Template[]>([]);
//   const [videosLoading, setVideosLoading] = useState(false);
//   const [showLangMenu, setShowLangMenu] = useState(false);
//   const [mediaTab, setMediaTab] = useState<MediaTab>('image');

//   const styles = useMemo(
//     () => createStyles(colors, insets.top, insets.bottom),
//     [colors, insets.top, insets.bottom],
//   );

//   // Language badlay tyare te language ni templates API mathi fetch thay chhe
//   useEffect(() => {
//     let active = true;

//     setLoading(true);

//     fetchTemplatesByLanguage(lang)
//       .then(list => {
//         if (active) {
//           setLangTemplates(list);
//         }
//       })
//       .catch(error => {
//         console.warn('[TemplateDetailScreen] Failed to fetch templates from backend:', error);
//       })
//       .finally(() => {
//         if (active) {
//           setLoading(false);
//         }
//       });

//     return () => {
//       active = false;
//     };
//   }, [lang]);

//   useEffect(() => {
//     let active = true;

//     setVideosLoading(true);

//     fetchFestivalVideosByLanguage(template.category, lang)
//       .then(list => {
//         if (active) {
//           setRelatedVideos(list);
//         }
//       })
//       .finally(() => {
//         if (active) {
//           setVideosLoading(false);
//         }
//       });

//     return () => {
//       active = false;
//     };
//   }, [lang, template.category]);

//   // Header title English ma j rahe chhe
//   const festival = useMemo(() => findTemplateFestival(template), [template]);

//   const headerTitle = festival ? festival.name : template.category;
//   const displayTemplate =
//     langTemplates.find(item => item.id === template.id) ?? template;
//   const availableTemplates = useMemo(() => {
//     const byId = new Map<string, Template>();

//     langTemplates.forEach(item => byId.set(item.id, item));
//     if (!byId.has(template.id)) {
//       byId.set(template.id, template);
//     }

//     return Array.from(byId.values());
//   }, [langTemplates, template]);

//   // Image templates (video chhodi ne), same festival/category thi
//   const relatedImages = useMemo(() => {
//     const sameCategory = availableTemplates.filter(
//       item => item.category === template.category,
//     );

//     const pool = festival
//       ? getFestivalTemplates(festival, availableTemplates)
//       : sameCategory;

//     const isCandidate = (item: Template) =>
//       item.id !== template.id && !isVideoItem(item);

//     let list = pool.filter(isCandidate);

//     if (list.length === 0) {
//       list = sameCategory.filter(isCandidate);
//     }

//     const pinnedFirst = [
//       ...list.filter(item => item.tags.includes('pinterest')),
//       ...list.filter(item => !item.tags.includes('pinterest')),
//     ];

//     return pinnedFirst.slice(0, RELATED_LIMIT);
//   }, [template, festival, availableTemplates]);

//   // Video templates
//   const videos = useMemo(
//     () => {
//       const candidates = [
//         ...availableTemplates.filter(
//           item =>
//             item.category.trim().toLowerCase() ===
//             template.category.trim().toLowerCase(),
//         ),
//         ...relatedVideos,
//       ];
//       const byId = new Map(
//         candidates.map(item => [item.id, item] as const),
//       );

//       return Array.from(byId.values())
//         .filter(
//           item =>
//             item.id !== template.id &&
//             item.category.trim().toLowerCase() ===
//             template.category.trim().toLowerCase() &&
//             getSectionTemplates('video', [item]).length > 0,
//         )
//         .slice(0, VIDEO_LIMIT);
//     },
//     [template, relatedVideos, availableTemplates],
//   );

//   const currentList = mediaTab === 'image' ? relatedImages : videos;
//   const currentListLoading =
//     mediaTab === 'image' ? loading : videosLoading;

//   const renderTile = (item: Template, list: Template[]) => {
//     const isVideo = isVideoItem(item);

//     return (
//       <Pressable
//         key={item.id}
//         style={({ pressed }) => [styles.tile, pressed && { opacity: 0.75 }]}
//         onPress={() => onOpenTemplate(item, list)}
//         accessibilityRole="button"
//         accessibilityLabel={`Open ${item.title}`}
//       >
//         <View style={styles.tileImageBox}>
//           {isVideo && item.mediaUrl ? (
//             <Video
//               source={{ uri: item.mediaUrl }}
//               style={styles.tileImage}
//               resizeMode="cover"
//               paused
//               muted
//               repeat
//             />
//           ) : (
//             <Image
//               source={item.background}
//               style={styles.tileImage}
//               resizeMode="cover"
//             />
//           )}
//           {!isVideo && Boolean(item.text && item.text.trim()) && (
//             <View style={styles.tileCopyWrap}>
//               <Text
//                 style={[styles.tileCopy, { color: item.textColor }]}
//                 numberOfLines={2}
//               >
//                 {item.text}
//               </Text>
//             </View>
//           )}

//           {isVideo && (
//             <View style={styles.playOverlay}>
//               <Icon name="play-circle" size={34} color="#FFFFFF" />
//             </View>
//           )}
//         </View>

//         <Text style={styles.tileName} numberOfLines={1}>
//           {item.title}
//         </Text>
//       </Pressable>
//     );
//   };

//   return (
//     <View style={styles.screen}>
//       {/* HEADER: back, title, language, next */}

//       <View style={styles.header}>
//         <Pressable
//           style={styles.iconButton}
//           onPress={onBack}
//           accessibilityRole="button"
//           accessibilityLabel="Back"
//         >
//           <Icon name="arrow-back" size={22} color={colors.text} />
//         </Pressable>

//         <View style={styles.titleBox}>
//           <Text style={styles.title} numberOfLines={1}>
//             {headerTitle}
//           </Text>

//           <Text style={styles.subTitle} numberOfLines={1}>
//             {displayTemplate.title}
//           </Text>
//         </View>

//         <Pressable
//           style={styles.translatePill}
//           onPress={() => setShowLangMenu(prev => !prev)}
//           accessibilityRole="button"
//           accessibilityLabel="Change language"
//         >
//           <Icon name="language-outline" size={18} color={PURPLE} />
//           <Text style={styles.translateText}>{LANGUAGE_LABEL[lang]}</Text>
//           <Icon
//             name={showLangMenu ? 'chevron-up' : 'chevron-down'}
//             size={13}
//             color={PURPLE}
//           />
//         </Pressable>

//         <Pressable
//           style={styles.nextButton}
//           onPress={() => onUse(displayTemplate)}
//           accessibilityRole="button"
//           accessibilityLabel="Go to create post"
//         >
//           <Text style={styles.nextText}>Next</Text>
//           <Icon name="arrow-forward" size={15} color="#FFFFFF" />
//         </Pressable>
//       </View>

//       {/* LANGUAGE MENU */}

//       {showLangMenu && (
//         <View style={styles.langMenu}>
//           {LANGUAGES.map(code => {
//             const selected = code === lang;

//             return (
//               <Pressable
//                 key={code}
//                 style={[styles.langItem, selected && styles.langItemActive]}
//                 onPress={() => {
//                   setLang(code);
//                   setShowLangMenu(false);
//                 }}
//                 accessibilityRole="button"
//                 accessibilityLabel={`Language ${LANGUAGE_LABEL[code]}`}
//               >
//                 <Text
//                   style={[
//                     styles.langItemText,
//                     selected && styles.langItemTextActive,
//                   ]}
//                 >
//                   {LANGUAGE_LABEL[code]}
//                 </Text>

//                 {selected && <Icon name="checkmark" size={16} color={PURPLE} />}
//               </Pressable>
//             );
//           })}
//         </View>
//       )}

//       <ScrollView
//         showsVerticalScrollIndicator={false}
//         contentContainerStyle={styles.content}
//       >
//         {/* MAIN PREVIEW */}

//         <View style={styles.mainImageBox}>
//           {displayTemplate.mediaType === 'video' &&
//             displayTemplate.mediaUrl ? (
//             <Video
//               source={{ uri: displayTemplate.mediaUrl }}
//               style={styles.mainImage}
//               resizeMode="cover"
//               controls
//               muted
//               repeat
//             />
//           ) : (
//             <Image
//               source={displayTemplate.background}
//               style={styles.mainImage}
//               resizeMode="cover"
//             />
//           )}
//           {Boolean(displayTemplate.text && displayTemplate.text.trim()) && (
//             <View style={styles.mainCopyWrap}>
//               <Text
//                 style={[
//                   styles.mainCopy,
//                   {
//                     color: displayTemplate.textColor,
//                     fontSize: Math.min(displayTemplate.fontSize, 34),
//                   },
//                 ]}
//               >
//                 {displayTemplate.text}
//               </Text>
//             </View>
//           )}
//         </View>

//         {/* IMAGE / VIDEO TABS */}

//         <View style={styles.segment}>
//           <Pressable
//             style={[
//               styles.segmentItem,
//               mediaTab === 'image' && styles.segmentItemActive,
//             ]}
//             onPress={() => setMediaTab('image')}
//             accessibilityRole="tab"
//           >
//             <Icon
//               name="images-outline"
//               size={16}
//               color={mediaTab === 'image' ? '#FFFFFF' : colors.subText}
//             />
//             <Text
//               style={[
//                 styles.segmentText,
//                 mediaTab === 'image' && styles.segmentTextActive,
//               ]}
//             >
//               Images
//             </Text>
//           </Pressable>

//           <Pressable
//             style={[
//               styles.segmentItem,
//               mediaTab === 'video' && styles.segmentItemActive,
//             ]}
//             onPress={() => setMediaTab('video')}
//             accessibilityRole="tab"
//           >
//             <Icon
//               name="videocam-outline"
//               size={16}
//               color={mediaTab === 'video' ? '#FFFFFF' : colors.subText}
//             />
//             <Text
//               style={[
//                 styles.segmentText,
//                 mediaTab === 'video' && styles.segmentTextActive,
//               ]}
//             >
//               Videos
//             </Text>
//           </Pressable>
//         </View>

//         {currentListLoading ? (
//           <ActivityIndicator size="large" color={PURPLE} style={styles.loader} />
//         ) : currentList.length > 0 ? (
//           <View style={styles.grid}>
//             {currentList.map(item => renderTile(item, currentList))}
//           </View>
//         ) : (
//           <Text style={styles.emptyText}>
//             {mediaTab === 'image'
//               ? 'No related image templates yet.'
//               : 'No video templates yet.'}
//           </Text>
//         )}
//       </ScrollView>
//     </View>
//   );
// }

// // ==============================
// // STYLES
// // ==============================

// function createStyles(c: ThemeColors, topInset: number, bottomInset: number) {
//   return StyleSheet.create({
//     screen: {
//       flex: 1,
//       backgroundColor: c.screen,
//       paddingTop: topInset + 6,
//     },

//     header: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       paddingHorizontal: 20,
//       paddingBottom: 12,
//       gap: 8,
//       borderBottomWidth: StyleSheet.hairlineWidth,
//       borderBottomColor: c.border,
//     },

//     iconButton: {
//       width: 40,
//       height: 40,
//       borderRadius: 13,
//       alignItems: 'center',
//       justifyContent: 'center',
//       backgroundColor: c.iconBg,
//     },

//     titleBox: {
//       flex: 1,
//     },

//     title: {
//       fontSize: 16,
//       fontWeight: '800',
//       color: c.text,
//     },

//     subTitle: {
//       fontSize: 11,
//       color: c.subText,
//       marginTop: 2,
//     },

//     translatePill: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       gap: 5,
//       paddingHorizontal: 9,
//       paddingVertical: 6,
//       borderRadius: 16,
//       backgroundColor: c.iconBg,
//     },

//     translateText: {
//       fontSize: 12,
//       fontWeight: '700',
//       color: PURPLE,
//     },

//     langMenu: {
//       position: 'absolute',
//       top: topInset + 70,
//       right: 20,
//       zIndex: 10,
//       elevation: 8,
//       width: 160,
//       borderRadius: 14,
//       padding: 6,
//       backgroundColor: c.screen,
//       borderWidth: StyleSheet.hairlineWidth,
//       borderColor: c.border,
//       shadowColor: '#000',
//       shadowOpacity: 0.12,
//       shadowRadius: 10,
//       shadowOffset: { width: 0, height: 4 },
//     },

//     langItem: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       justifyContent: 'space-between',
//       paddingHorizontal: 12,
//       paddingVertical: 10,
//       borderRadius: 10,
//     },

//     langItemActive: {
//       backgroundColor: c.iconBg,
//     },

//     langItemText: {
//       fontSize: 13,
//       fontWeight: '600',
//       color: c.text,
//     },

//     langItemTextActive: {
//       color: PURPLE,
//       fontWeight: '800',
//     },

//     nextButton: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       gap: 4,
//       paddingHorizontal: 12,
//       paddingVertical: 8,
//       borderRadius: 16,
//       backgroundColor: PURPLE,
//     },

//     nextText: {
//       fontSize: 12,
//       fontWeight: '800',
//       color: '#FFFFFF',
//     },

//     content: {
//       paddingHorizontal: 20,
//       paddingTop: 16,
//       paddingBottom: bottomInset + 24,
//     },

//     mainImageBox: {
//       width: CONTENT_WIDTH,
//       height: CONTENT_WIDTH * 1.25,
//       borderRadius: 18,
//       overflow: 'hidden',
//       backgroundColor: c.iconBg,
//       alignSelf: 'center',
//     },

//     mainImage: {
//       width: '100%',
//       height: '100%',
//     },

//     mainCopyWrap: {
//       position: 'absolute',
//       top: '52%',
//       left: 18,
//       right: 18,
//       alignItems: 'center',
//       justifyContent: 'center',
//       paddingHorizontal: 12,
//     },

//     mainCopy: {
//       fontWeight: '900',
//       textAlign: 'center',
//       textShadowColor: 'rgba(0,0,0,0.8)',
//       textShadowOffset: { width: 0, height: 2 },
//       textShadowRadius: 6,
//     },

//     segment: {
//       flexDirection: 'row',
//       marginTop: 24,
//       marginBottom: 14,
//       padding: 4,
//       borderRadius: 14,
//       backgroundColor: c.iconBg,
//     },

//     segmentItem: {
//       flex: 1,
//       flexDirection: 'row',
//       alignItems: 'center',
//       justifyContent: 'center',
//       gap: 6,
//       height: 38,
//       borderRadius: 11,
//     },

//     segmentItemActive: {
//       backgroundColor: PURPLE,
//     },

//     segmentText: {
//       fontSize: 13,
//       fontWeight: '700',
//       color: c.subText,
//     },

//     segmentTextActive: {
//       color: '#FFFFFF',
//     },

//     loader: {
//       marginVertical: 30,
//     },

//     grid: {
//       flexDirection: 'row',
//       flexWrap: 'wrap',
//       justifyContent: 'space-between',
//       rowGap: 14,
//     },

//     tile: {
//       width: '31.5%',
//     },

//     tileImageBox: {
//       width: '100%',
//       aspectRatio: 1,
//       borderRadius: 10,
//       overflow: 'hidden',
//       backgroundColor: c.iconBg,
//     },

//     tileImage: {
//       width: '100%',
//       height: '100%',
//     },

//     tileCopyWrap: {
//       position: 'absolute',
//       top: '52%',
//       left: 4,
//       right: 4,
//       alignItems: 'center',
//       justifyContent: 'center',
//     },

//     tileCopy: {
//       fontSize: 9,
//       fontWeight: '900',
//       textAlign: 'center',
//       textShadowColor: 'rgba(0,0,0,0.8)',
//       textShadowOffset: { width: 0, height: 1 },
//       textShadowRadius: 4,
//     },

//     playOverlay: {
//       ...StyleSheet.absoluteFill,
//       alignItems: 'center',
//       justifyContent: 'center',
//       backgroundColor: 'rgba(0,0,0,0.25)',
//     },

//     tileName: {
//       color: c.text,
//       fontSize: 11,
//       fontWeight: '700',
//       marginTop: 6,
//     },

//     emptyText: {
//       color: c.subText,
//       fontSize: 12,
//       paddingVertical: 10,
//     },
//   });
// }


import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import Video from 'react-native-video';
import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import { type Template } from './templates';
import {
  getSectionTemplates,
  getTemplateSearchText,
  getInspirationSubCategory,
} from './sections';
import { getRelatedInspirationTemplates } from './inspirationRelated';
import {
  FESTIVAL_CALENDAR,
  getFestivalTemplates,
  type Festival,
} from './festivals';
import {
  fetchFestivalVideosByLanguage,
  fetchTemplatesByLanguage,
  type AppLanguage,
} from '../Home/templateApi';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CONTENT_WIDTH = SCREEN_WIDTH - 40;
const RELATED_LIMIT = 9;
const MORE_LIKE_THIS_LIMIT = 12;
const VIDEO_LIMIT = 9;
const PURPLE = '#7C3AED';

type MediaTab = 'image' | 'video';

const LANGUAGES: AppLanguage[] = ['en', 'hi', 'gu'];

const LANGUAGE_LABEL: Record<AppLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी',
  gu: 'ગુજરાતી',
};

// Greeting / Wish Card ઓળખવા માટે.
// "Christmas Sale", "New Year Offer" જેવા promotional templates
// આ filter માંથી દૂર નહીં થાય.
function isGreetingCard(template: Template): boolean {
  const searchText = [
    template.id,
    template.title,
    template.category,
    template.text,
    ...(template.tags ?? []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    /\bgreetings?\b/.test(searchText) ||
    /\bgreeting cards?\b/.test(searchText) ||
    /\bwish cards?\b/.test(searchText) ||
    /\bfestival wishes\b/.test(searchText) ||
    /\bwishes template\b/.test(searchText)
  );
}

function findTemplateFestival(template: Template): Festival | null {
  const normalize = (value: string) =>
    value.trim().toLowerCase().replace(/[’‘]/g, "'");

  const categoryMatch = FESTIVAL_CALENDAR.find(
    festival => normalize(festival.name) === normalize(template.category),
  );

  if (categoryMatch) {
    return categoryMatch;
  }

  const text = getTemplateSearchText(template);

  return (
    FESTIVAL_CALENDAR.find(festival =>
      festival.keywords.some(keyword => text.includes(keyword.toLowerCase())),
    ) ?? null
  );
}

function isVideoItem(template: Template): boolean {
  return getSectionTemplates('video', [template]).length > 0;
}

type Props = {
  template: Template;
  allTemplates?: Template[];
  showMoreLikeThis?: boolean;
  onBack: () => void;
  onUse: (template: Template) => void;
  onOpenTemplate: (template: Template, list: Template[]) => void;
};

export default function TemplateDetailScreen({
  template,
  allTemplates,
  showMoreLikeThis = false,
  onBack,
  onUse,
  onOpenTemplate,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [lang, setLang] = useState<AppLanguage>('en');
  const [langTemplates, setLangTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [relatedVideos, setRelatedVideos] = useState<Template[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [mediaTab, setMediaTab] = useState<MediaTab>('image');

  const styles = useMemo(
    () => createStyles(colors, insets.top, insets.bottom),
    [colors, insets.top, insets.bottom],
  );

  useEffect(() => {
    // Use already-loaded templates without making an extra network request when in default language
    if (allTemplates && allTemplates.length > 0 && lang === 'en') {
      return;
    }

    let active = true;

    setLoading(true);

    fetchTemplatesByLanguage(lang)
      .then(list => {
        if (active) {
          setLangTemplates(list);
        }
      })
      .catch(error => {
        console.warn(
          '[TemplateDetailScreen] Failed to fetch templates from backend:',
          error,
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [lang, allTemplates]);

  useEffect(() => {
    let active = true;

    setVideosLoading(true);

    fetchFestivalVideosByLanguage(template.category, lang)
      .then(list => {
        if (active) {
          setRelatedVideos(list);
        }
      })
      .catch(error => {
        console.warn(
          '[TemplateDetailScreen] Failed to fetch festival videos:',
          error,
        );
      })
      .finally(() => {
        if (active) {
          setVideosLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [lang, template.category]);

  const festival = useMemo(
    () => findTemplateFestival(template),
    [template],
  );

  const headerTitle = festival ? festival.name : template.category;

  // Sub-category for "More like this" filtering
  const subCategory = useMemo(
    () => getInspirationSubCategory(template),
    [template],
  );

  const displayTemplate =
    langTemplates.find(item => item.id === template.id) ?? template;

  const availableTemplates = useMemo(() => {
    const byId = new Map<string, Template>();

    (allTemplates ?? []).forEach(item => {
      if (item && !isGreetingCard(item)) {
        byId.set(item.id, item);
      }
    });

    langTemplates.forEach(item => {
      if (!isGreetingCard(item)) {
        byId.set(item.id, item);
      }
    });

    if (!byId.has(template.id) && !isGreetingCard(template)) {
      byId.set(template.id, template);
    }

    return Array.from(byId.values());
  }, [allTemplates, langTemplates, template]);

  // Related image templates: selected festival/category only.
  // Greeting cards and videos are excluded.
  const relatedImages = useMemo(() => {
    const sameCategory = availableTemplates.filter(
      item =>
        item.category.trim().toLowerCase() ===
        template.category.trim().toLowerCase(),
    );

    const pool = festival
      ? getFestivalTemplates(festival, availableTemplates)
      : sameCategory;

    const isCandidate = (item: Template) =>
      item.id !== template.id &&
      !isVideoItem(item) &&
      !isGreetingCard(item);

    let list = pool.filter(isCandidate);

    if (list.length === 0) {
      list = sameCategory.filter(isCandidate);
    }

    const pinnedFirst = [
      ...list.filter(item => item.tags?.includes('pinterest')),
      ...list.filter(item => !item.tags?.includes('pinterest')),
    ];

    return pinnedFirst.slice(0, RELATED_LIMIT);
  }, [template, festival, availableTemplates]);

  // "More like this" based on matching sub-category, filled from inspiring pool if < 2 (max 12)
  const isInspiringContext = useMemo(
    () =>
      showMoreLikeThis ||
      subCategory !== 'Other' ||
      getSectionTemplates('inspiring', [template]).length > 0,
    [showMoreLikeThis, subCategory, template],
  );

  const moreLikeThis = useMemo(() => {
    if (!isInspiringContext) return [];
    return getRelatedInspirationTemplates(
      template,
      availableTemplates,
      MORE_LIKE_THIS_LIMIT,
    );
  }, [isInspiringContext, availableTemplates, template]);

  // Related video templates: selected category only.
  // Greeting cards are excluded here too.
  const videos = useMemo(() => {
    const candidates = [
      ...availableTemplates.filter(
        item =>
          item.category.trim().toLowerCase() ===
          template.category.trim().toLowerCase(),
      ),
      ...relatedVideos,
    ];

    const byId = new Map(
      candidates.map(item => [item.id, item] as const),
    );

    return Array.from(byId.values())
      .filter(
        item =>
          item.id !== template.id &&
          !isGreetingCard(item) &&
          item.category.trim().toLowerCase() ===
            template.category.trim().toLowerCase() &&
          getSectionTemplates('video', [item]).length > 0,
      )
      .slice(0, VIDEO_LIMIT);
  }, [template, relatedVideos, availableTemplates]);

  const currentList = mediaTab === 'image' ? relatedImages : videos;

  const currentListLoading =
    mediaTab === 'image' ? loading : videosLoading;

  const renderTile = (item: Template, list: Template[]) => {
    const isVideo = isVideoItem(item);

    return (
      <Pressable
        key={item.id}
        style={({ pressed }) => [
          styles.tile,
          pressed && { opacity: 0.75 },
        ]}
        onPress={() => onOpenTemplate(item, list)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.title}`}
      >
        <View style={styles.tileImageBox}>
          {isVideo && item.mediaUrl ? (
            <Video
              source={{ uri: item.mediaUrl }}
              style={styles.tileImage}
              resizeMode="cover"
              paused
              muted
              repeat
            />
          ) : (
            <Image
              source={item.background}
              style={styles.tileImage}
              resizeMode="cover"
            />
          )}

          {!isVideo && Boolean(item.text && item.text.trim()) && (
            <View style={styles.tileCopyWrap}>
              <Text
                style={[styles.tileCopy, { color: item.textColor }]}
                numberOfLines={2}
              >
                {item.text}
              </Text>
            </View>
          )}

          {isVideo && (
            <View style={styles.playOverlay}>
              <Icon name="play-circle" size={34} color="#FFFFFF" />
            </View>
          )}
        </View>

        <Text style={styles.tileName} numberOfLines={1}>
          {item.title}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          style={styles.iconButton}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.titleBox}>
          <Text style={styles.title} numberOfLines={1}>
            {headerTitle}
          </Text>

          <Text style={styles.subTitle} numberOfLines={1}>
            {displayTemplate.title}
          </Text>
        </View>

        <Pressable
          style={styles.translatePill}
          onPress={() => setShowLangMenu(prev => !prev)}
          accessibilityRole="button"
          accessibilityLabel="Change language"
        >
          <Icon name="language-outline" size={18} color={PURPLE} />
          <Text style={styles.translateText}>{LANGUAGE_LABEL[lang]}</Text>
          <Icon
            name={showLangMenu ? 'chevron-up' : 'chevron-down'}
            size={13}
            color={PURPLE}
          />
        </Pressable>

        <Pressable
          style={styles.nextButton}
          onPress={() => onUse(displayTemplate)}
          accessibilityRole="button"
          accessibilityLabel="Go to create post"
        >
          <Text style={styles.nextText}>Next</Text>
          <Icon name="arrow-forward" size={15} color="#FFFFFF" />
        </Pressable>
      </View>

      {showLangMenu && (
        <View style={styles.langMenu}>
          {LANGUAGES.map(code => {
            const selected = code === lang;

            return (
              <Pressable
                key={code}
                style={[
                  styles.langItem,
                  selected && styles.langItemActive,
                ]}
                onPress={() => {
                  setLang(code);
                  setShowLangMenu(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Language ${LANGUAGE_LABEL[code]}`}
              >
                <Text
                  style={[
                    styles.langItemText,
                    selected && styles.langItemTextActive,
                  ]}
                >
                  {LANGUAGE_LABEL[code]}
                </Text>

                {selected && (
                  <Icon name="checkmark" size={16} color={PURPLE} />
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.mainImageBox}>
          {displayTemplate.mediaType === 'video' &&
          displayTemplate.mediaUrl ? (
            <Video
              source={{ uri: displayTemplate.mediaUrl }}
              style={styles.mainImage}
              resizeMode="cover"
              controls
              muted
              repeat
            />
          ) : (
            <Image
              source={displayTemplate.background}
              style={styles.mainImage}
              resizeMode="cover"
            />
          )}

          {Boolean(
            displayTemplate.text && displayTemplate.text.trim(),
          ) && (
            <View style={styles.mainCopyWrap}>
              <Text
                style={[
                  styles.mainCopy,
                  {
                    color: displayTemplate.textColor,
                    fontSize: Math.min(displayTemplate.fontSize, 34),
                  },
                ]}
              >
                {displayTemplate.text}
              </Text>
            </View>
          )}
        </View>

        {moreLikeThis.length > 0 && (
          <View style={styles.moreLikeThisSection}>
            <Text style={styles.moreLikeThisTitle}>
              {subCategory !== 'Other'
                ? `More like this (${subCategory})`
                : 'More like this'}
            </Text>
            <View style={styles.grid}>
              {moreLikeThis.map(item => renderTile(item, moreLikeThis))}
            </View>
          </View>
        )}

        <View style={styles.segment}>
          <Pressable
            style={[
              styles.segmentItem,
              mediaTab === 'image' && styles.segmentItemActive,
            ]}
            onPress={() => setMediaTab('image')}
            accessibilityRole="tab"
          >
            <Icon
              name="images-outline"
              size={16}
              color={mediaTab === 'image' ? '#FFFFFF' : colors.subText}
            />
            <Text
              style={[
                styles.segmentText,
                mediaTab === 'image' && styles.segmentTextActive,
              ]}
            >
              Images
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentItem,
              mediaTab === 'video' && styles.segmentItemActive,
            ]}
            onPress={() => setMediaTab('video')}
            accessibilityRole="tab"
          >
            <Icon
              name="videocam-outline"
              size={16}
              color={mediaTab === 'video' ? '#FFFFFF' : colors.subText}
            />
            <Text
              style={[
                styles.segmentText,
                mediaTab === 'video' && styles.segmentTextActive,
              ]}
            >
              Videos
            </Text>
          </Pressable>
        </View>

        {currentListLoading ? (
          <ActivityIndicator
            size="large"
            color={PURPLE}
            style={styles.loader}
          />
        ) : currentList.length > 0 ? (
          <View style={styles.grid}>
            {currentList.map(item => renderTile(item, currentList))}
          </View>
        ) : (
          <Text style={styles.emptyText}>
            {mediaTab === 'image'
              ? 'No related image templates yet.'
              : 'No video templates yet.'}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(
  c: ThemeColors,
  topInset: number,
  bottomInset: number,
) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 6,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingBottom: 12,
      gap: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },

    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.iconBg,
    },

    titleBox: {
      flex: 1,
    },

    title: {
      fontSize: 16,
      fontWeight: '800',
      color: c.text,
    },

    subTitle: {
      fontSize: 11,
      color: c.subText,
      marginTop: 2,
    },

    translatePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: c.iconBg,
    },

    translateText: {
      fontSize: 12,
      fontWeight: '700',
      color: PURPLE,
    },

    langMenu: {
      position: 'absolute',
      top: topInset + 70,
      right: 20,
      zIndex: 10,
      elevation: 8,
      width: 160,
      borderRadius: 14,
      padding: 6,
      backgroundColor: c.screen,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      shadowColor: '#000',
      shadowOpacity: 0.12,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },

    langItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 10,
    },

    langItemActive: {
      backgroundColor: c.iconBg,
    },

    langItemText: {
      fontSize: 13,
      fontWeight: '600',
      color: c.text,
    },

    langItemTextActive: {
      color: PURPLE,
      fontWeight: '800',
    },

    nextButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 16,
      backgroundColor: PURPLE,
    },

    nextText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#FFFFFF',
    },

    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: bottomInset + 24,
    },

    mainImageBox: {
      width: CONTENT_WIDTH,
      height: CONTENT_WIDTH * 1.25,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
      alignSelf: 'center',
    },

    mainImage: {
      width: '100%',
      height: '100%',
    },

    mainCopyWrap: {
      position: 'absolute',
      top: '52%',
      left: 18,
      right: 18,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
    },

    mainCopy: {
      fontWeight: '900',
      textAlign: 'center',
      textShadowColor: 'rgba(0,0,0,0.8)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 6,
    },

    segment: {
      flexDirection: 'row',
      marginTop: 24,
      marginBottom: 14,
      padding: 4,
      borderRadius: 14,
      backgroundColor: c.iconBg,
    },

    segmentItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      height: 38,
      borderRadius: 11,
    },

    segmentItemActive: {
      backgroundColor: PURPLE,
    },

    segmentText: {
      fontSize: 13,
      fontWeight: '700',
      color: c.subText,
    },

    segmentTextActive: {
      color: '#FFFFFF',
    },

    loader: {
      marginVertical: 30,
    },

    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 14,
    },

    tile: {
      width: '31.5%',
    },

    tileImageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },

    tileImage: {
      width: '100%',
      height: '100%',
    },

    tileCopyWrap: {
      position: 'absolute',
      top: '52%',
      left: 4,
      right: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },

    tileCopy: {
      fontSize: 9,
      fontWeight: '900',
      textAlign: 'center',
      textShadowColor: 'rgba(0,0,0,0.8)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },

    playOverlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.25)',
    },

    tileName: {
      color: c.text,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 6,
    },

    emptyText: {
      color: c.subText,
      fontSize: 12,
      paddingVertical: 10,
    },

    moreLikeThisSection: {
      paddingTop: 22,
      paddingBottom: 6,
    },

    moreLikeThisTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
      marginBottom: 12,
    },

    moreLikeThisTile: {
      width: 120,
      marginRight: 12,
    },

    moreLikeThisTileImage: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
    },

    moreLikeThisTileName: {
      marginTop: 6,
      fontSize: 11,
      fontWeight: '700',
      color: c.text,
      textAlign: 'center',
    },

    moreLikeThisRow: {
      paddingRight: 20,
    },
  });
}
