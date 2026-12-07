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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/ionicons';
import { SvgUri } from 'react-native-svg';

import { useTheme } from '../theme/ThemeContext';
import { STICKERS, type Sticker } from './Sticker';
import { catalogService, type CatalogStickerCategory, type CatalogStickerItem } from './catalogService';
import {
  getStickerUrl,
  getRecentStickers,
  addRecentSticker,
  getFavoriteStickers,
  toggleFavoriteSticker,
} from './stickerService';
import LoadingSkeleton from '../components/LoadingSkeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = 16;
const GRID_GAP = 10;
const COLUMNS = 3;
const ITEM_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

interface StickerScreenProps {
  onBack: () => void;
  onSelectSticker: (sticker: Sticker) => void;
}

interface SvgStickerCardProps {
  sticker: Sticker;
  isSelected: boolean;
  isFavorite: boolean;
  onSelect: (st: Sticker) => void;
  onToggleFavorite: (id: string) => void;
  colors: any;
}

function SvgStickerCard({
  sticker,
  isSelected,
  isFavorite,
  onSelect,
  onToggleFavorite,
  colors,
}: SvgStickerCardProps) {
  const [svgFailed, setSvgFailed] = useState(false);
  const url = sticker.url || getStickerUrl(sticker);

  return (
    <Pressable
      onPress={() => onSelect(sticker)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isSelected ? colors.accent || '#7C3AED' : colors.border,
          borderWidth: isSelected ? 2 : 1,
        },
        pressed && styles.cardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={sticker.name || sticker.text}
    >
      {/* Heart icon for favorite */}
      <TouchableOpacity
        onPress={() => onToggleFavorite(sticker.id)}
        style={styles.heartButton}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Icon
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={16}
          color={isFavorite ? '#EF4444' : colors.subText}
        />
      </TouchableOpacity>

      {/* SVG Icon or Emoji Fallback */}
      <View style={styles.svgContainer}>
        {url && !svgFailed ? (
          <SvgUri
            width={64}
            height={64}
            uri={url}
            onError={() => {
              console.log('[StickerScreen] SvgUri load failed for:', url);
              setSvgFailed(true);
            }}
          />
        ) : (
          <Text style={styles.emojiFallback}>{sticker.emoji || '✨'}</Text>
        )}
      </View>

      {/* Sticker name caption only when selected */}
      {isSelected && (
        <Text style={[styles.captionText, { color: colors.text }]} numberOfLines={1}>
          {sticker.name || sticker.text}
        </Text>
      )}
    </Pressable>
  );
}

export default function StickerScreen({
  onBack,
  onSelectSticker,
}: StickerScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [allStickers, setAllStickers] = useState<Sticker[]>([]);
  const [categories, setCategories] = useState<CatalogStickerCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Load stickers, categories, recents, and favorites on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setLoading(true);

        const [catalog, recents, favorites] = await Promise.all([
          catalogService.fetchCatalog(),
          getRecentStickers(),
          getFavoriteStickers(),
        ]);

        if (!isMounted) return;

        setRecentIds(recents);
        setFavoriteIds(favorites);

        if (catalog && catalog.stickers && catalog.stickers.items?.length > 0) {
          const mapped: Sticker[] = catalog.stickers.items.map((it: CatalogStickerItem) => ({
            id: it.id,
            name: it.name,
            text: it.name,
            categoryId: it.category,
            category: it.category,
            emoji: '✨',
            tags: it.tags || [],
            source: it.source,
            set: it.set,
            icon: it.icon,
            cloudinaryPath: it.cloudinaryPath,
            url: getStickerUrl(it),
          }));
          setAllStickers(mapped);
          setCategories(catalog.stickers.categories || []);
        } else {
          // Offline fallback to existing STICKERS
          console.log('[StickerScreen] Catalog unavailable, using offline fallback STICKERS.');
          const offlineMapped: Sticker[] = STICKERS.map(s => ({
            ...s,
            name: s.text,
            category: s.categoryId,
            url: '',
          }));
          setAllStickers(offlineMapped);
          setCategories([]);
        }
      } catch (err) {
        console.warn('[StickerScreen] Error loading stickers:', err);
        // Fallback on catch
        const offlineMapped: Sticker[] = STICKERS.map(s => ({
          ...s,
          name: s.text,
          category: s.categoryId,
          url: '',
        }));
        setAllStickers(offlineMapped);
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

  // Filter stickers by active category and search query
  const filteredStickers = useMemo(() => {
    let result = allStickers;

    if (activeCategory !== 'all') {
      const catLower = activeCategory.toLowerCase();
      result = result.filter(
        s => (s.category || s.categoryId || '').toLowerCase() === catLower
      );
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      result = result.filter(
        s =>
          (s.name || s.text || '').toLowerCase().includes(q) ||
          (s.tags && s.tags.some(t => t.toLowerCase().includes(q))) ||
          (s.tag && s.tag.toLowerCase().includes(q))
      );
    }

    return result;
  }, [allStickers, activeCategory, query]);

  // Recents list
  const recentStickers = useMemo(() => {
    if (recentIds.length === 0) return [];
    const idMap = new Map<string, Sticker>();
    allStickers.forEach(s => idMap.set(s.id, s));
    return recentIds
      .map(id => idMap.get(id))
      .filter((s): s is Sticker => Boolean(s));
  }, [recentIds, allStickers]);

  const handleSelect = async (sticker: Sticker) => {
    setSelectedId(sticker.id);
    const resolvedUrl = sticker.url || getStickerUrl(sticker);
    const selectedSticker: Sticker = {
      ...sticker,
      id: sticker.id,
      name: sticker.name || sticker.text,
      category: sticker.category || sticker.categoryId,
      url: resolvedUrl,
      text: sticker.name || sticker.text,
      emoji: sticker.emoji || '✨',
    };

    // Update recents
    await addRecentSticker(sticker.id);
    const updatedRecents = await getRecentStickers();
    setRecentIds(updatedRecents);

    // Call parent contract
    onSelectSticker(selectedSticker);
  };

  const handleToggleFavorite = async (id: string) => {
    await toggleFavoriteSticker(id);
    const updated = await getFavoriteStickers();
    setFavoriteIds(updated);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.screen, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton} hitSlop={8}>
          <Icon name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Sticker Library</Text>
          <Text style={[styles.headerSubtitle, { color: colors.subText }]}>
            High-quality SVG icons and stickers
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Input */}
      <View style={[styles.searchBar, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
        <Icon name="search-outline" size={18} color={colors.subText} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search stickers by name or tags..."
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

      {/* Category Chips Bar */}
      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <Pressable
            onPress={() => setActiveCategory('all')}
            style={[
              styles.chip,
              {
                backgroundColor: activeCategory === 'all' ? colors.accent : colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: activeCategory === 'all' ? '#FFFFFF' : colors.text },
              ]}
            >
              🌟 All
            </Text>
          </Pressable>

          {categories.map(cat => {
            const isActive = activeCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setActiveCategory(cat.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? colors.accent : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {cat.emoji} {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Recently Used Horizontal Row */}
      {recentStickers.length > 0 && (
        <View style={styles.recentSection}>
          <Text style={[styles.sectionTitle, { color: colors.subText }]}>Recently Used</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentScroll}
          >
            {recentStickers.map(st => {
              const url = st.url || getStickerUrl(st);
              return (
                <TouchableOpacity
                  key={`recent-${st.id}`}
                  onPress={() => handleSelect(st)}
                  style={[styles.recentItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  {url ? (
                    <SvgUri width={36} height={36} uri={url} />
                  ) : (
                    <Text style={{ fontSize: 24 }}>{st.emoji || '✨'}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Main Grid Content */}
      {loading ? (
        <LoadingSkeleton rows={6} columns={3} itemHeight={96} padding={HORIZONTAL_PADDING} />
      ) : filteredStickers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="happy-outline" size={48} color={colors.subText} />
          <Text style={[styles.emptyText, { color: colors.subText }]}>No stickers found</Text>
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={styles.clearSearchBtn}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Clear Search</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredStickers}
          keyExtractor={item => item.id}
          numColumns={COLUMNS}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <SvgStickerCard
              sticker={item}
              isSelected={item.id === selectedId}
              isFavorite={favoriteIds.includes(item.id)}
              onSelect={handleSelect}
              onToggleFavorite={handleToggleFavorite}
              colors={colors}
            />
          )}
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
  backButton: {
    padding: 6,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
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
  chipsContainer: {
    marginVertical: 10,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  recentSection: {
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  recentScroll: {
    gap: 10,
  },
  recentItem: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 40,
    gap: GRID_GAP,
  },
  card: {
    width: ITEM_WIDTH,
    height: 96,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: GRID_GAP,
    marginBottom: GRID_GAP,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    position: 'relative',
    padding: 6,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  heartButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 2,
    padding: 4,
  },
  svgContainer: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiFallback: {
    fontSize: 36,
  },
  captionText: {
    fontSize: 10,
    marginTop: 4,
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
  clearSearchBtn: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
