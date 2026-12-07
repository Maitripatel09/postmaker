import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FastImage from 'react-native-fast-image';

import { useTheme } from '../theme/ThemeContext';
import { BACKGROUND_TEMPLATES, type BackgroundTemplate } from './backgrounds';
import { catalogService, type CatalogBackgroundItem } from './catalogService';
import { cloudinaryUrl } from './assets';
import LoadingSkeleton from '../components/LoadingSkeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 10;
const HORIZONTAL_PADDING = 16;
const COLUMNS = 3;
const ITEM_WIDTH =
  (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

type Props = {
  onBack: () => void;
  onSelectBackground: (bg: BackgroundTemplate) => void;
  selectedBackgroundId?: string | null;
};

export default function BackgroundScreen({
  onBack,
  onSelectBackground,
  selectedBackgroundId,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [backgrounds, setBackgrounds] = useState<BackgroundTemplate[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    selectedBackgroundId ?? null
  );

  // Load backgrounds from catalog with local fallback
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setLoading(true);
        const catalogBgList = await catalogService.getBackgrounds();

        if (!isMounted) return;

        if (catalogBgList && catalogBgList.length > 0) {
          const mapped: BackgroundTemplate[] = catalogBgList.map(
            (item: CatalogBackgroundItem) => ({
              id: item.id,
              category: item.category,
              cloudinaryPath: item.cloudinaryPath,
              source: {
                uri: cloudinaryUrl(item.cloudinaryPath, { width: 200 }),
              },
            })
          );
          setBackgrounds(mapped);

          // Extract distinct categories
          const uniqueCats = Array.from(
            new Set(mapped.map(m => m.category).filter(Boolean))
          );
          setCategories(['All', ...uniqueCats]);
        } else {
          // Fallback to local BACKGROUND_TEMPLATES
          console.log('[BackgroundScreen] Catalog unavailable, using local fallbacks.');
          setBackgrounds(BACKGROUND_TEMPLATES);
          const uniqueCats = Array.from(
            new Set(BACKGROUND_TEMPLATES.map(m => m.category).filter(Boolean))
          );
          setCategories(['All', ...uniqueCats]);
        }
      } catch (err) {
        console.warn('[BackgroundScreen] Load error:', err);
        setBackgrounds(BACKGROUND_TEMPLATES);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredData = useMemo(() => {
    let list = backgrounds;
    if (activeCategory !== 'All') {
      const catLower = activeCategory.toLowerCase();
      list = list.filter(b => b.category.toLowerCase().includes(catLower));
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        b =>
          b.category.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q)
      );
    }
    return list;
  }, [backgrounds, activeCategory, query]);

  const handleSelect = (item: BackgroundTemplate) => {
    setSelectedId(item.id);

    // If it has a cloudinary path, pass the full resolution URL to the editor
    const fullSource = item.cloudinaryPath
      ? { uri: cloudinaryUrl(item.cloudinaryPath) }
      : item.source;

    onSelectBackground({
      ...item,
      source: fullSource,
    });
  };

  const renderItem = ({ item }: { item: BackgroundTemplate }) => {
    const isSelected = item.id === selectedId;
    const isUri = typeof item.source === 'object' && 'uri' in item.source;

    return (
      <Pressable
        onPress={() => handleSelect(item)}
        style={({ pressed }) => [
          styles.card,
          {
            borderColor: isSelected ? colors.accent || '#7C3AED' : colors.border,
            borderWidth: isSelected ? 3 : 1,
            backgroundColor: colors.card,
          },
          pressed && { opacity: 0.85 },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Select ${item.category} background`}
      >
        <FastImage
          source={
            isUri
              ? {
                  uri: (item.source as { uri: string }).uri,
                  priority: 'normal',
                  cache: 'immutable',
                }
              : (item.source as any)
          }
          style={styles.image}
          objectFit="cover"
        />

        {/* Selected Accent Checkmark Badge */}
        {isSelected && (
          <View style={[styles.checkmarkBadge, { backgroundColor: colors.accent || '#7C3AED' }]}>
            <Icon name="checkmark" size={16} color="#FFFFFF" />
          </View>
        )}

        <View style={styles.overlayTextContainer}>
          <Text style={styles.overlayText} numberOfLines={1}>
            {item.category}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.screen, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} hitSlop={8}>
          <Icon name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.title, { color: colors.text }]}>Background Library</Text>
          <Text style={[styles.subtitle, { color: colors.subText }]}>
            High-definition Cloudinary backgrounds
          </Text>
        </View>
        <View style={{ width: 42 }} />
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBar, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
        <Icon name="search-outline" size={18} color={colors.subText} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search textures, festivals, colors..."
          placeholderTextColor={colors.subText}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Icon name="close-circle" size={18} color={colors.subText} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Horizontal Chips */}
      <View style={styles.categoryContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {categories.map(cat => {
            const isActive = activeCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: isActive ? colors.accent : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Grid Content */}
      {loading ? (
        <LoadingSkeleton rows={6} columns={3} itemHeight={ITEM_WIDTH * 1.3} padding={HORIZONTAL_PADDING} />
      ) : filteredData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="images-outline" size={48} color={colors.subText} />
          <Text style={[styles.emptyText, { color: colors.subText }]}>No backgrounds found</Text>
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={{ marginTop: 10 }}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Clear Search</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          numColumns={COLUMNS}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 6,
  },
  headerTitleGroup: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    paddingVertical: 2,
  },
  categoryContainer: {
    marginVertical: 10,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 40,
    gap: GRID_GAP,
  },
  card: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH * 1.3,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    marginRight: GRID_GAP,
    marginBottom: GRID_GAP,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  checkmarkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    zIndex: 5,
  },
  overlayTextContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  overlayText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '500',
    marginTop: 12,
  },
});
