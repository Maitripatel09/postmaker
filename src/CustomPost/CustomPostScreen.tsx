
// import React, { useEffect, useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   Pressable,
//   StyleSheet,
//   ScrollView,
//   Image,
// } from 'react-native';

// import Icon from '@react-native-vector-icons/ionicons';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';

// import { useTheme, type ThemeColors } from '../theme/ThemeContext';

// import CreateScreen, { type ToolType } from '../Home/CreateScreen';
// import TemplateDetailScreen from '../Home/TemplateDetailScreen';
// import { type Template } from '../Home/templates';
// import { fetchAllDynamicTemplates } from '../Home/templateApi';
// import {
//   FESTIVAL_CALENDAR,
//   getFestivalTemplates,
//   type Festival,
// } from '../Home/festivals';

// export default function CustomPostScreen() {
//   const { colors } = useTheme();
//   const insets = useSafeAreaInsets();

//   const styles = useMemo(
//     () => createStyles(colors, insets.top),
//     [colors, insets.top],
//   );

//   const [query, setQuery] = useState('');
//   const [selectedFestival, setSelectedFestival] = useState<Festival | null>(null);
//   const [allTemplates, setAllTemplates] = useState<Template[]>([]);
//   const [templateLoadError, setTemplateLoadError] = useState('');

//   // Dashboard jevi template selection states
//   const [createType, setCreateType] = useState<ToolType | null>(null);
//   const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);

//   // Template detail page states
//   const [detailList, setDetailList] = useState<Template[]>([]);
//   const [detailIndex, setDetailIndex] = useState(0);

//   useEffect(() => {
//     let mounted = true;
//     fetchAllDynamicTemplates({ language: 'en' })
//       .then(templates => {
//         if (mounted) {
//           setAllTemplates(templates);
//           setTemplateLoadError(
//             templates.length === 0
//               ? 'No templates are available from the backend.'
//               : '',
//           );
//         }
//       })
//       .catch(err => {
//         console.warn('[CustomPostScreen] Failed to fetch templates from backend:', err);
//         if (mounted) {
//           setAllTemplates([]);
//           setTemplateLoadError(
//             'Unable to load templates from the backend. Check your internet connection and server.',
//           );
//         }
//       });

//     return () => {
//       mounted = false;
//     };
//   }, []);

//   const festivalCards = useMemo(
//     () =>
//       FESTIVAL_CALENDAR.map(festival => ({
//         festival,
//         templates: getFestivalTemplates(festival, allTemplates),
//       })),
//     [allTemplates],
//   );

//   const filteredFestivals = useMemo(() => {
//     const term = query.trim().toLowerCase();

//     if (!term) return festivalCards;

//     return festivalCards.filter(({ festival }) =>
//       [festival.name, festival.key, ...festival.keywords]
//         .join(' ')
//         .toLowerCase()
//         .includes(term),
//     );
//   }, [festivalCards, query]);

//   const filteredTemplates = useMemo(() => {
//     if (!selectedFestival) return [];

//     const term = query.trim().toLowerCase();
//     return getFestivalTemplates(selectedFestival, allTemplates).filter(template =>
//       [template.title, template.category, ...template.tags]
//         .join(' ')
//         .toLowerCase()
//         .includes(term),
//     );
//   }, [allTemplates, query, selectedFestival]);

//   // Template par click: Dashboard jevi detail screen
//   const openTemplate = (
//     template: Template,
//     list: Template[] = [template],
//   ) => {
//     const safeList = list.some(item => item.id === template.id)
//       ? list
//       : [template];

//     setDetailList(safeList);
//     setDetailIndex(
//       safeList.findIndex(item => item.id === template.id),
//     );
//   };

//   // Detail screen close
//   const closeDetail = () => {
//     setDetailList([]);
//     setDetailIndex(0);
//   };

//   // Use Template: CreateScreen ma selected template mokalvu
//   const startCreateWithTemplate = (template: Template) => {
//     closeDetail();
//     setActiveTemplate(template);
//     setCreateType('photo');
//   };

//   // Currently selected detail template
//   const activeDetail: Template | null =
//     detailList[detailIndex] ?? null;

//   // CreateScreen mathi back
//   const handleCreateBack = () => {
//     setCreateType(null);
//     setActiveTemplate(null);
//   };

//   // =====================================
//   // TEMPLATE DETAIL SCREEN
//   // =====================================

//   if (activeDetail) {
//     return (
//       <TemplateDetailScreen
//         template={activeDetail}
//         onBack={closeDetail}
//         onUse={startCreateWithTemplate}
//         onOpenTemplate={openTemplate}
//       />
//     );
//   }

//   // =====================================
//   // CREATE SCREEN
//   // =====================================

//   if (createType !== null) {
//     return (
//       <CreateScreen
//         type={createType}
//         template={activeTemplate ?? undefined}
//         onBack={handleCreateBack}
//       />
//     );
//   }

//   // =====================================
//   // CUSTOM POST TEMPLATE LIST
//   // =====================================

//   const showFestivalTemplates = selectedFestival !== null;

//   return (
//     <View style={styles.screen}>
//       {showFestivalTemplates && (
//         <View style={styles.categoryHeader}>
//           <Pressable
//             style={styles.backButton}
//             onPress={() => {
//               setSelectedFestival(null);
//               setQuery('');
//             }}
//             accessibilityRole="button"
//             accessibilityLabel="Back to festival categories"
//           >
//             <Icon name="arrow-back" size={20} color={colors.text} />
//           </Pressable>
//           <View style={styles.categoryTitleBox}>
//             <Text style={styles.categoryTitle}>
//               {selectedFestival.name}
//             </Text>
//             <Text style={styles.categoryCount}>
//               {filteredTemplates.length} templates
//             </Text>
//           </View>
//         </View>
//       )}

//       {/* Search */}
//       <View style={styles.searchWrap}>
//         <View style={styles.search}>
//           <Icon
//             name="search-outline"
//             size={20}
//             color={colors.subText}
//           />

//           <TextInput
//             style={styles.searchInput}
//             placeholder={
//               showFestivalTemplates
//                 ? `Search ${selectedFestival.name} templates...`
//                 : 'Search festivals...'
//             }
//             placeholderTextColor={colors.subText}
//             value={query}
//             onChangeText={setQuery}
//             returnKeyType="search"
//             clearButtonMode="while-editing"
//             autoCorrect={false}
//           />

//           {query.length > 0 && (
//             <Pressable onPress={() => setQuery('')}>
//               <Icon
//                 name="close-circle"
//                 size={19}
//                 color={colors.subText}
//               />
//             </Pressable>
//           )}
//         </View>
//       </View>

//       {/* One card per festival; selecting it opens its designs. */}
//       <ScrollView
//         contentContainerStyle={styles.content}
//         showsVerticalScrollIndicator={false}
//         keyboardShouldPersistTaps="handled"
//       >
//         {templateLoadError ? (
//           <Text style={styles.centerText}>{templateLoadError}</Text>
//         ) : null}

//         {showFestivalTemplates ? (
//           filteredTemplates.length === 0 ? (
//             <View style={styles.centerBox}>
//               <Icon
//                 name="images-outline"
//                 size={48}
//                 color={colors.subText}
//               />
//               <Text style={styles.centerText}>
//                 {query ? 'No templates found' : 'No templates yet'}
//               </Text>
//             </View>
//           ) : (
//             <View style={styles.grid}>
//               {filteredTemplates.map(item => (
//                 <Pressable
//                   key={item.id}
//                   style={({ pressed }) => [
//                     styles.card,
//                     pressed && { opacity: 0.75 },
//                   ]}
//                   onPress={() => openTemplate(item, filteredTemplates)}
//                   accessibilityRole="button"
//                   accessibilityLabel={`View template ${item.title}`}
//                 >
//                   <View style={styles.imageBox}>
//                     <Image
//                       source={item.background}
//                       style={styles.image}
//                       resizeMode="cover"
//                     />
//                     {!item.id.startsWith('auto_') && Boolean(item.text) && (
//                       <View style={styles.posterCopyWrap}>
//                         <Text
//                           style={[
//                             styles.posterCopy,
//                             { color: item.textColor },
//                           ]}
//                           numberOfLines={2}
//                         >
//                           {item.text}
//                         </Text>
//                       </View>
//                     )}
//                   </View>
//                   <Text style={styles.cardTitle} numberOfLines={1}>
//                     {item.title}
//                   </Text>
//                 </Pressable>
//               ))}
//             </View>
//           )
//         ) : filteredFestivals.length === 0 ? (
//           <View style={styles.centerBox}>
//             <Icon
//               name="calendar-outline"
//               size={48}
//               color={colors.subText}
//             />

//             <Text style={styles.centerText}>
//               {query ? 'No festivals found' : 'No festivals available'}
//             </Text>
//           </View>
//         ) : (
//           <View style={styles.grid}>
//             {filteredFestivals.map(({ festival, templates }) => (
//               <Pressable
//                 key={festival.key}
//                 style={({ pressed }) => [
//                   styles.card,
//                   pressed && { opacity: 0.75 },
//                 ]}
//                 onPress={() => {
//                   setSelectedFestival(festival);
//                   setQuery('');
//                 }}
//                 accessibilityRole="button"
//                 accessibilityLabel={`View ${festival.name} templates`}
//               >
//                 <View style={styles.imageBox}>
//                   {templates[0]?.background ? (
//                     <Image
//                       source={templates[0].background}
//                       style={styles.image}
//                       resizeMode="cover"
//                     />
//                   ) : null}
//                   {templates[0] && !templates[0].id.startsWith('auto_') && Boolean(templates[0].text) && (
//                     <View style={styles.posterCopyWrap}>
//                       <Text
//                         style={[
//                           styles.posterCopy,
//                           { color: templates[0].textColor },
//                         ]}
//                         numberOfLines={2}
//                       >
//                         {templates[0].text}
//                       </Text>
//                     </View>
//                   )}
//                 </View>

//                 <Text style={styles.cardTitle} numberOfLines={1}>
//                   {festival.name}
//                 </Text>
//               </Pressable>
//             ))}
//           </View>
//         )}
//       </ScrollView>
//     </View>
//   );
// }

// function createStyles(c: ThemeColors, topInset: number) {
//   return StyleSheet.create({
//     screen: {
//       flex: 1,
//       backgroundColor: c.screen,
//       paddingTop: topInset + 6,
//     },

//     searchWrap: {
//       paddingHorizontal: 20,
//     },

//     categoryHeader: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       gap: 12,
//       paddingHorizontal: 20,
//       paddingBottom: 12,
//     },

//     backButton: {
//       width: 40,
//       height: 40,
//       alignItems: 'center',
//       justifyContent: 'center',
//       borderRadius: 13,
//       backgroundColor: c.iconBg,
//     },

//     categoryTitleBox: {
//       flex: 1,
//     },

//     categoryTitle: {
//       color: c.text,
//       fontSize: 17,
//       fontWeight: '800',
//     },

//     categoryCount: {
//       color: c.subText,
//       fontSize: 12,
//       marginTop: 2,
//     },

//     search: {
//       height: 47,
//       borderRadius: 15,
//       backgroundColor: c.iconBg,
//       flexDirection: 'row',
//       alignItems: 'center',
//       paddingHorizontal: 14,
//       gap: 9,
//       marginBottom: 16,
//     },

//     searchInput: {
//       flex: 1,
//       fontSize: 14,
//       color: c.text,
//       paddingVertical: 0,
//     },

//     content: {
//       paddingHorizontal: 20,
//       paddingBottom: 30,
//       flexGrow: 1,
//     },

//     grid: {
//       flexDirection: 'row',
//       flexWrap: 'wrap',
//       justifyContent: 'space-between',
//       rowGap: 14,
//     },

//     card: {
//       width: '31.5%',
//     },

//     imageBox: {
//       width: '100%',
//       aspectRatio: 1,
//       borderRadius: 10,
//       overflow: 'hidden',
//       backgroundColor: c.iconBg,
//     },

//     image: {
//       width: '100%',
//       height: '100%',
//     },

//     posterCopyWrap: {
//       position: 'absolute',
//       top: 0,
//       right: 0,
//       bottom: 0,
//       left: 0,
//       alignItems: 'center',
//       justifyContent: 'center',
//       paddingHorizontal: 10,
//       backgroundColor: 'rgba(0,0,0,0.12)',
//     },

//     posterCopy: {
//       fontSize: 13,
//       fontWeight: '900',
//       textAlign: 'center',
//       textShadowColor: 'rgba(0,0,0,0.75)',
//       textShadowOffset: { width: 0, height: 1 },
//       textShadowRadius: 4,
//     },

//     cardTitle: {
//       marginTop: 6,
//       fontSize: 11,
//       fontWeight: '700',
//       color: c.text,
//     },

//     centerBox: {
//       flex: 1,
//       alignItems: 'center',
//       justifyContent: 'center',
//       paddingVertical: 60,
//       gap: 10,
//     },

//     centerText: {
//       fontSize: 13,
//       color: c.subText,
//       textAlign: 'center',
//     },
//   });
// }



import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';

import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, type ThemeColors } from '../theme/ThemeContext';

import CreateScreen, { type ToolType } from '../Home/CreateScreen';
import TemplateDetailScreen from '../Home/TemplateDetailScreen';
import { type Template } from '../Home/templates';
import { fetchAllDynamicTemplates } from '../Home/templateApi';
import {
  FESTIVAL_CALENDAR,
  getFestivalTemplates,
  type Festival,
} from '../Home/festivals';

// Greeting / Wish Card ઓળખવા માટે.
// Sale, Offer, Discount અને Business Promotion templates રાખવામાં આવશે.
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

// Festival ના સંબંધિત templates માંથી greeting cards દૂર કરે છે.
function getVisibleFestivalTemplates(
  festival: Festival,
  templates: Template[],
): Template[] {
  return getFestivalTemplates(festival, templates).filter(
    template => !isGreetingCard(template),
  );
}

export default function CustomPostScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () => createStyles(colors, insets.top),
    [colors, insets.top],
  );

  const [query, setQuery] = useState('');
  const [selectedFestival, setSelectedFestival] =
    useState<Festival | null>(null);

  const [allTemplates, setAllTemplates] = useState<Template[]>([]);
  const [templateLoadError, setTemplateLoadError] = useState('');

  const [createType, setCreateType] = useState<ToolType | null>(null);
  const [activeTemplate, setActiveTemplate] =
    useState<Template | null>(null);

  const [detailList, setDetailList] = useState<Template[]>([]);
  const [detailIndex, setDetailIndex] = useState(0);

  // Fetch templates from backend.
  useEffect(() => {
    let mounted = true;

    fetchAllDynamicTemplates({ language: 'en' })
      .then(templates => {
        if (!mounted) {
          return;
        }

        setAllTemplates(templates);

        setTemplateLoadError(
          templates.length === 0
            ? 'No templates are available from the backend.'
            : '',
        );
      })
      .catch(err => {
        console.warn(
          '[CustomPostScreen] Failed to fetch templates from backend:',
          err,
        );

        if (mounted) {
          setAllTemplates([]);

          setTemplateLoadError(
            'Unable to load templates from the backend. Check your internet connection and server.',
          );
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Festival cards: greeting cards remove કર્યા પછી જ બતાવો.
  // કોઈ festival માં visible template ના હોય તો તેની empty card પણ નહીં દેખાય.
  const festivalCards = useMemo(
    () =>
      FESTIVAL_CALENDAR.map(festival => ({
        festival,
        templates: getVisibleFestivalTemplates(festival, allTemplates),
      })).filter(({ templates }) => templates.length > 0),
    [allTemplates],
  );

  // Search festivals.
  const filteredFestivals = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) {
      return festivalCards;
    }

    return festivalCards.filter(({ festival }) =>
      [festival.name, festival.key, ...festival.keywords]
        .join(' ')
        .toLowerCase()
        .includes(term),
    );
  }, [festivalCards, query]);

  // Selected festival ના સંબંધિત templates જ બતાવો.
  // Greeting cards અહીં પણ remove થાય છે.
  const filteredTemplates = useMemo(() => {
    if (!selectedFestival) {
      return [];
    }

    const term = query.trim().toLowerCase();

    return getVisibleFestivalTemplates(
      selectedFestival,
      allTemplates,
    ).filter(template => {
      const searchableText = [
        template.title,
        template.category,
        template.text,
        ...(template.tags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(term);
    });
  }, [allTemplates, query, selectedFestival]);

  // Template open.
  const openTemplate = (
    template: Template,
    list: Template[] = [template],
  ) => {
    const visibleList = list.filter(item => !isGreetingCard(item));

    const safeList = visibleList.some(
      item => item.id === template.id,
    )
      ? visibleList
      : [template];

    setDetailList(safeList);

    setDetailIndex(
      safeList.findIndex(item => item.id === template.id),
    );
  };

  // Detail screen close.
  const closeDetail = () => {
    setDetailList([]);
    setDetailIndex(0);
  };

  // Use template in CreateScreen.
  const startCreateWithTemplate = (template: Template) => {
    closeDetail();
    setActiveTemplate(template);
    setCreateType('photo');
  };

  const activeDetail: Template | null =
    detailList[detailIndex] ?? null;

  // CreateScreen back.
  const handleCreateBack = () => {
    setCreateType(null);
    setActiveTemplate(null);
  };

  // TEMPLATE DETAIL SCREEN
  if (activeDetail) {
    return (
      <TemplateDetailScreen
        template={activeDetail}
        onBack={closeDetail}
        onUse={startCreateWithTemplate}
        onOpenTemplate={openTemplate}
      />
    );
  }

  // CREATE SCREEN
  if (createType !== null) {
    return (
      <CreateScreen
        type={createType}
        template={activeTemplate ?? undefined}
        onBack={handleCreateBack}
      />
    );
  }

  // CUSTOM POST TEMPLATE LIST
  const showFestivalTemplates = selectedFestival !== null;

  return (
    <View style={styles.screen}>
      {showFestivalTemplates && (
        <View style={styles.categoryHeader}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              setSelectedFestival(null);
              setQuery('');
            }}
            accessibilityRole="button"
            accessibilityLabel="Back to festival categories"
          >
            <Icon name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={styles.categoryTitleBox}>
            <Text style={styles.categoryTitle}>
              {selectedFestival.name}
            </Text>

            <Text style={styles.categoryCount}>
              {filteredTemplates.length} templates
            </Text>
          </View>
        </View>
      )}

      {/* SEARCH */}
      <View style={styles.searchWrap}>
        <View style={styles.search}>
          <Icon
            name="search-outline"
            size={20}
            color={colors.subText}
          />

          <TextInput
            style={styles.searchInput}
            placeholder={
              showFestivalTemplates
                ? `Search ${selectedFestival.name} templates...`
                : 'Search festivals...'
            }
            placeholderTextColor={colors.subText}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />

          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Icon
                name="close-circle"
                size={19}
                color={colors.subText}
              />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {templateLoadError ? (
          <Text style={styles.centerText}>
            {templateLoadError}
          </Text>
        ) : null}

        {/* SELECTED FESTIVAL TEMPLATES */}
        {showFestivalTemplates ? (
          filteredTemplates.length === 0 ? (
            <View style={styles.centerBox}>
              <Icon
                name="images-outline"
                size={48}
                color={colors.subText}
              />

              <Text style={styles.centerText}>
                {query
                  ? 'No templates found'
                  : 'No templates yet'}
              </Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {filteredTemplates.map(item => (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && { opacity: 0.75 },
                  ]}
                  onPress={() =>
                    openTemplate(item, filteredTemplates)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`View template ${item.title}`}
                >
                  <View style={styles.imageBox}>
                    <Image
                      source={item.background}
                      style={styles.image}
                      resizeMode="cover"
                    />

                    {!item.id.startsWith('auto_') &&
                      Boolean(item.text) && (
                        <View style={styles.posterCopyWrap}>
                          <Text
                            style={[
                              styles.posterCopy,
                              { color: item.textColor },
                            ]}
                            numberOfLines={2}
                          >
                            {item.text}
                          </Text>
                        </View>
                      )}
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          )
        ) : filteredFestivals.length === 0 ? (
          <View style={styles.centerBox}>
            <Icon
              name="calendar-outline"
              size={48}
              color={colors.subText}
            />

            <Text style={styles.centerText}>
              {query
                ? 'No festivals found'
                : 'No festivals available'}
            </Text>
          </View>
        ) : (
          // FESTIVAL CATEGORY CARDS
          <View style={styles.grid}>
            {filteredFestivals.map(({ festival, templates }) => (
              <Pressable
                key={festival.key}
                style={({ pressed }) => [
                  styles.card,
                  pressed && { opacity: 0.75 },
                ]}
                onPress={() => {
                  setSelectedFestival(festival);
                  setQuery('');
                }}
                accessibilityRole="button"
                accessibilityLabel={`View ${festival.name} templates`}
              >
                <View style={styles.imageBox}>
                  {templates[0]?.background ? (
                    <Image
                      source={templates[0].background}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  ) : null}

                  {templates[0] &&
                    !templates[0].id.startsWith('auto_') &&
                    Boolean(templates[0].text) && (
                      <View style={styles.posterCopyWrap}>
                        <Text
                          style={[
                            styles.posterCopy,
                            { color: templates[0].textColor },
                          ]}
                          numberOfLines={2}
                        >
                          {templates[0].text}
                        </Text>
                      </View>
                    )}
                </View>

                <Text style={styles.cardTitle} numberOfLines={1}>
                  {festival.name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(c: ThemeColors, topInset: number) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 6,
    },

    searchWrap: {
      paddingHorizontal: 20,
    },

    categoryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
    },

    backButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 13,
      backgroundColor: c.iconBg,
    },

    categoryTitleBox: {
      flex: 1,
    },

    categoryTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
    },

    categoryCount: {
      color: c.subText,
      fontSize: 12,
      marginTop: 2,
    },

    search: {
      height: 47,
      borderRadius: 15,
      backgroundColor: c.iconBg,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      gap: 9,
      marginBottom: 16,
    },

    searchInput: {
      flex: 1,
      fontSize: 14,
      color: c.text,
      paddingVertical: 0,
    },

    content: {
      paddingHorizontal: 20,
      paddingBottom: 30,
      flexGrow: 1,
    },

    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 14,
    },

    card: {
      width: '31.5%',
    },

    imageBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },

    image: {
      width: '100%',
      height: '100%',
    },

    posterCopyWrap: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 10,
      backgroundColor: 'rgba(0,0,0,0.12)',
    },

    posterCopy: {
      fontSize: 13,
      fontWeight: '900',
      textAlign: 'center',
      textShadowColor: 'rgba(0,0,0,0.75)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },

    cardTitle: {
      marginTop: 6,
      fontSize: 11,
      fontWeight: '700',
      color: c.text,
    },

    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
      gap: 10,
    },

    centerText: {
      fontSize: 13,
      color: c.subText,
      textAlign: 'center',
    },
  });
}
