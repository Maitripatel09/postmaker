import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import type { Draft } from '../CreateScreen';

interface DraftsListModalProps {
  visible: boolean;
  onClose: () => void;
  drafts: Draft[];
  currentDraftId: string;
  onSaveNewDraft: () => void;
  onUpdateCurrentDraft: () => void;
  onSelectDraft: (draft: Draft) => void;
  onDeleteDraft: (id: string) => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PURPLE = '#7C3AED';

export default function DraftsListModal({
  visible,
  onClose,
  drafts,
  currentDraftId,
  onSaveNewDraft,
  onUpdateCurrentDraft,
  onSelectDraft,
  onDeleteDraft,
}: DraftsListModalProps) {
  const confirmDelete = (id: string, title: string) => {
    Alert.alert(
      'Delete Draft',
      `Are you sure you want to delete "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteDraft(id),
        },
      ],
    );
  };

  const formatDate = (timestamp: number) => {
    try {
      const d = new Date(timestamp);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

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
              <Icon name="save" size={20} color={PURPLE} />
              <Text style={styles.headerTitle}>Draft Projects</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{drafts.length}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={10}
              style={styles.closeBtn}
            >
              <Icon name="close" size={18} color={PURPLE} />
            </TouchableOpacity>
          </View>

          {/* Action Buttons to Save */}
          <View style={styles.saveActionRow}>
            <TouchableOpacity
              style={styles.saveActionBtn}
              onPress={() => {
                onUpdateCurrentDraft();
                onClose();
              }}
            >
              <Icon name="cloud-upload-outline" size={16} color="#FFFFFF" />
              <Text style={styles.saveActionBtnText}>Save Changes</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveAsNewBtn}
              onPress={() => {
                onSaveNewDraft();
                onClose();
              }}
            >
              <Icon name="add-circle-outline" size={16} color={PURPLE} />
              <Text style={styles.saveAsNewBtnText}>Save As New</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionHeader}>Saved Drafts</Text>

          {/* Drafts List */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {drafts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="document-text-outline" size={38} color="#9CA3AF" />
                <Text style={styles.emptyText}>No saved drafts yet</Text>
                <Text style={styles.emptySubText}>
                  Your saved projects will appear here for easy editing
                </Text>
              </View>
            ) : (
              drafts.map(item => {
                const isCurrent = item.id === currentDraftId;
                const textCount = item.state?.texts?.length || 0;
                const hasFrame = Boolean(item.state?.frameId);
                const hasImage = Boolean(item.state?.posterImage);

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.draftCard,
                      isCurrent && styles.draftCardCurrent,
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.draftClickable}
                      onPress={() => {
                        onSelectDraft(item);
                        onClose();
                      }}
                      activeOpacity={0.75}
                    >
                      <View style={styles.cardIconWrap}>
                        <Icon name="image-outline" size={18} color={PURPLE} />
                      </View>

                      <View style={styles.cardDetails}>
                        <View style={styles.titleRow}>
                          <Text style={styles.draftTitle} numberOfLines={1}>
                            {item.title || 'Untitled Post'}
                          </Text>
                          {isCurrent && (
                            <View style={styles.currentBadge}>
                              <Text style={styles.currentBadgeText}>Current</Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.draftDate}>
                          Updated {formatDate(item.updatedAt || item.createdAt)}
                        </Text>

                        <View style={styles.tagsRow}>
                          <Text style={styles.tagText}>{textCount} texts</Text>
                          {hasFrame && <Text style={styles.tagText}>• Frame</Text>}
                          {hasImage && <Text style={styles.tagText}>• Image</Text>}
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* Delete button */}
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => confirmDelete(item.id, item.title)}
                      hitSlop={8}
                    >
                      <Icon name="trash-outline" size={17} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: SCREEN_HEIGHT * 0.75,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDE9FE',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F1B2E',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  badgeText: {
    color: PURPLE,
    fontSize: 12,
    fontWeight: '800',
  },
  saveActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  saveActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PURPLE,
    paddingVertical: 11,
    borderRadius: 10,
  },
  saveActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  saveAsNewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F5F3FF',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  saveAsNewBtnText: {
    color: PURPLE,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  scroll: {
    maxHeight: SCREEN_HEIGHT * 0.48,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyText: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
  emptySubText: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  draftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  draftCardCurrent: {
    borderColor: PURPLE,
    borderWidth: 1.5,
    backgroundColor: '#F5F3FF',
  },
  draftClickable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 8,
  },
  cardIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDetails: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  currentBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  currentBadgeText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '700',
  },
  draftDate: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  tagText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: PURPLE,
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
});