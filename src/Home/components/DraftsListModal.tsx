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
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Icon name="close" size={22} color="#9CA3AF" />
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
              <Icon name="add-circle-outline" size={16} color="#C4B5FD" />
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
                <Icon name="document-text-outline" size={38} color="#6B7280" />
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
    maxHeight: SCREEN_HEIGHT * 0.75,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
  },
  saveAsNewBtnText: {
    color: '#C4B5FD',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#9CA3AF',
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
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  emptySubText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  draftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#231F38',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  draftCardCurrent: {
    borderColor: PURPLE,
    backgroundColor: '#29224A',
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
    borderRadius: 9,
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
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
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  currentBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  currentBadgeText: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '700',
  },
  draftDate: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  tagText: {
    fontSize: 10.5,
    color: '#C4B5FD',
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 8,
  },
});
