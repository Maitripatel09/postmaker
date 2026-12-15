import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import {
  fetchUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  cacheNotifications,

  getCachedNotifications,
  type NotificationItem,
} from '../utils/notifications';

type NotificationTypeConfig = {
  [key: string]: { color: string; icon: string };
};

const TYPE_CONFIG: NotificationTypeConfig = {
  welcome: { color: '#10B981', icon: '👋' },
  subscription_expiry: { color: '#F59E0B', icon: '⚠️' },
  promo_offer: { color: '#8B5CF6', icon: '🎁' },
  system_alert: { color: '#EF4444', icon: '🔔' },
  payment_success: { color: '#10B981', icon: '✅' },
  download_limit: { color: '#F59E0B', icon: '📥' },
  festival_tomorrow: { color: '#3B82F6', icon: '📅' },
  festival_today: { color: '#3B82F6', icon: '🎉' },
  business_growth: { color: '#6366F1', icon: '📈' },
  premium_daily: { color: '#8B5CF6', icon: '💎' },
};

type Props = {
  visible?: boolean;
  onClose?: () => void;
  onNotificationPress?: (notification: NotificationItem) => void;
  _userId?: string;
};

export default function NotificationsModal({
  visible = true,
  onClose = () => { },
  onNotificationPress,
  _userId,
}: Props) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const cached = await getCachedNotifications();
      if (cached.length > 0) {
        setNotifications(cached);
      }

      const result = await fetchUserNotifications({ limit: 50, skip: 0, unreadOnly: false });
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      await cacheNotifications(result.notifications);
    } catch (err) {
      console.warn('[NotificationsModal] load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleMarkRead = useCallback(async (id: string) => {
    const success = await markNotificationRead(id);
    if (success) {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      await cacheNotifications(
        notifications.map((n) =>
          n.id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n
        )
      );
    }
  }, [notifications]);

  const handleMarkAllRead = useCallback(async () => {
    const count = await markAllNotificationsRead();
    if (count > 0) {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
      await cacheNotifications(
        notifications.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() }))
      );
    }
  }, [notifications]);

  useEffect(() => {
    if (visible) {
      loadNotifications();
    }
  }, [visible, loadNotifications]);

  const typeConfig = (type: string) => TYPE_CONFIG[type] || { color: '#6B7280', icon: '📢' };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.modalContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Notifications</Text>
          {unreadCount > 0 ? (
            <TouchableOpacity style={styles.markAllRead} onPress={handleMarkAllRead}>
              <Text style={styles.markAllReadText}>Mark all read</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.loadingText}>Loading notifications...</Text>
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No notifications yet</Text>
              <Text style={styles.emptySubtext}>
                You will receive festival reminders, promo offers, and system alerts here.
              </Text>
            </View>
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={(item) => item.id}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={loadNotifications} />
              }
              renderItem={({ item }) => {
                const config = typeConfig(item.type);
                return (
                  <TouchableOpacity
                    style={[
                      styles.notificationItem,
                      !item.read && styles.notificationItemUnread,
                    ]}
                    onPress={() => {
                      handleMarkRead(item.id);
                      onNotificationPress?.(item);
                    }}
                  >
                    <View style={styles.iconBadge}>
                      <Text style={styles.iconText}>{config.icon}</Text>
                    </View>
                    <View style={styles.notificationBody}>
                      <Text style={[styles.notificationTitle, !item.read && styles.notificationTitleUnread]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.notificationBodyText, !item.read && styles.notificationBodyUnread]}>
                        {item.body}
                      </Text>
                      <Text style={styles.notificationTime}>
                        {new Date(item.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    {!item.read ? (
                      <View style={styles.unreadDot} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No notifications yet</Text>
                </View>
              }
            />
          )}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.closeFooter} onPress={onClose}>
            <Text style={styles.closeFooterText}>Close</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F8FAFC',
  },
  closeButton: {
    padding: 6,
  },
  closeText: {
    fontSize: 22,
    color: '#6B7280',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  markAllRead: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  markAllReadText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4F46E5',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  notificationItemUnread: {
    backgroundColor: '#F0F4FF',
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
  },
  notificationBody: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  notificationTitleUnread: {
    color: '#1F2937',
  },
  notificationBodyText: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  notificationBodyUnread: {
    color: '#374151',
  },
  notificationTime: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4F46E5',
    marginLeft: 8,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F8FAFC',
  },
  closeFooter: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  closeFooterText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4F46E5',
  },
});
