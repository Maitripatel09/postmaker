import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';

export type CanvasLayer = {
  id: string;
  type:
  | 'background'
  | 'template'
  | 'frame'
  | 'image'
  | 'text'
  | 'sticker'
  | 'logo'
  | 'watermark';
  title: string;
  icon: string;
  isHidden: boolean;
  isLocked: boolean;
  zIndex: number;
};

interface LayerManagerModalProps {
  visible: boolean;
  onClose: () => void;
  layers: CanvasLayer[];
  selectedLayerId?: string | null;
  onSelectLayer: (id: string) => void;
  onToggleHide: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PURPLE = '#7C3AED';

export default function LayerManagerModal({
  visible,
  onClose,
  layers,
  selectedLayerId,
  onSelectLayer,
  onToggleHide,
  onToggleLock,
  onDeleteLayer,
  onMoveLayer,
}: LayerManagerModalProps) {
  // Sort layers top to bottom for display (highest zIndex at top)
  const sortedLayers = [...layers].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Icon name="layers" size={20} color={PURPLE} />
              <Text style={styles.headerTitle}>Layers</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{layers.length}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <Icon name="close" size={22} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.hintText}>
            Tap a layer to select. Tap arrows to bring forward or send backward.
          </Text>

          {/* Layer List */}
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {sortedLayers.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="layers-outline" size={36} color="#6B7280" />
                <Text style={styles.emptyText}>No layers on canvas</Text>
              </View>
            ) : (
              sortedLayers.map((layer, index) => {
                const isSelected = selectedLayerId === layer.id;
                const isTop = index === 0;
                const isBottom = index === sortedLayers.length - 1;

                return (
                  <TouchableOpacity
                    key={layer.id}
                    style={[
                      styles.layerItem,
                      isSelected && styles.layerItemSelected,
                      layer.isHidden && styles.layerItemHidden,
                    ]}
                    onPress={() => onSelectLayer(layer.id)}
                    activeOpacity={0.75}
                  >
                    {/* Icon & Title */}
                    <View style={styles.layerInfo}>
                      <View style={[styles.typeIconWrap, isSelected && styles.typeIconWrapSelected]}>
                        <Icon name={layer.icon as any} size={16} color={isSelected ? '#FFFFFF' : PURPLE} />
                      </View>
                      <View style={styles.titleWrap}>
                        <Text
                          style={[styles.layerTitle, isSelected && styles.layerTitleSelected]}
                          numberOfLines={1}
                        >
                          {layer.title}
                        </Text>
                        <Text style={styles.layerType}>{layer.type.toUpperCase()}</Text>
                      </View>
                    </View>

                    {/* Quick Layer Controls */}
                    <View style={styles.controlsRow}>
                      {/* Move Up */}
                      <TouchableOpacity
                        onPress={() => onMoveLayer(layer.id, 'up')}
                        disabled={isTop}
                        style={[styles.ctrlBtn, isTop && styles.ctrlBtnDisabled]}
                        hitSlop={6}
                      >
                        <Icon
                          name="chevron-up"
                          size={17}
                          color={isTop ? '#4B5563' : '#D1D5DB'}
                        />
                      </TouchableOpacity>

                      {/* Move Down */}
                      <TouchableOpacity
                        onPress={() => onMoveLayer(layer.id, 'down')}
                        disabled={isBottom}
                        style={[styles.ctrlBtn, isBottom && styles.ctrlBtnDisabled]}
                        hitSlop={6}
                      >
                        <Icon
                          name="chevron-down"
                          size={17}
                          color={isBottom ? '#4B5563' : '#D1D5DB'}
                        />
                      </TouchableOpacity>

                      {/* Visibility Toggle */}
                      <TouchableOpacity
                        onPress={() => onToggleHide(layer.id)}
                        style={styles.ctrlBtn}
                        hitSlop={6}
                      >
                        <Icon
                          name={layer.isHidden ? 'eye-off-outline' : 'eye-outline'}
                          size={17}
                          color={layer.isHidden ? '#EF4444' : '#10B981'}
                        />
                      </TouchableOpacity>

                      {/* Lock Toggle */}
                      <TouchableOpacity
                        onPress={() => onToggleLock(layer.id)}
                        style={styles.ctrlBtn}
                        hitSlop={6}
                      >
                        <Icon
                          name={layer.isLocked ? 'lock-closed' : 'lock-open-outline'}
                          size={16}
                          color={layer.isLocked ? '#F59E0B' : '#9CA3AF'}
                        />
                      </TouchableOpacity>

                      {/* Delete */}
                      {layer.type !== 'background' && (
                        <TouchableOpacity
                          onPress={() => onDeleteLayer(layer.id)}
                          style={styles.ctrlBtn}
                          hitSlop={6}
                        >
                          <Icon name="trash-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {/* Quick Actions Footer */}
          {selectedLayerId && (
            <View style={styles.footerActions}>
              <TouchableOpacity
                style={styles.footerBtn}
                onPress={() => onMoveLayer(selectedLayerId, 'top')}
              >
                <Icon name="arrow-up" size={15} color="#FFFFFF" />
                <Text style={styles.footerBtnText}>Bring to Front</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.footerBtn}
                onPress={() => onMoveLayer(selectedLayerId, 'bottom')}
              >
                <Icon name="arrow-down" size={15} color="#FFFFFF" />
                <Text style={styles.footerBtnText}>Send to Back</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#181528',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: SCREEN_HEIGHT * 0.72,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  badge: {
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.5)',
  },
  badgeText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  hintText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 14,
  },
  list: {
    maxHeight: SCREEN_HEIGHT * 0.48,
  },
  listContent: {
    gap: 8,
    paddingBottom: 8,
  },
  layerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#231F38',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  layerItemSelected: {
    borderColor: PURPLE,
    backgroundColor: '#2A224D',
  },
  layerItemHidden: {
    opacity: 0.55,
  },
  layerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  typeIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeIconWrapSelected: {
    backgroundColor: PURPLE,
  },
  titleWrap: {
    flex: 1,
  },
  layerTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#F3F4F6',
  },
  layerTitleSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  layerType: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ctrlBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnDisabled: {
    opacity: 0.35,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#352D5E',
    paddingVertical: 10,
    borderRadius: 10,
  },
  footerBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
});
