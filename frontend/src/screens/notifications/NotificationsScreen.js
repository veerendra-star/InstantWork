import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (pageNum = 1, append = false) => {
    try {
      setLoading(true);
      const response = await api.get(`/api/notifications?page=${pageNum}&limit=15`);
      const { notifications: list, totalPages: total } = response.data;
      
      if (append) {
        setNotifications(prev => [...prev, ...list]);
      } else {
        setNotifications(list);
      }
      
      setTotalPages(total);
      setPage(pageNum);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      Alert.alert('Error', 'Failed to fetch notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(1, false);
  }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true);
      await api.patch('/api/notifications/read-all');
      // Mark all read in current state
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
      Alert.alert('Error', 'Failed to mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (error) {
      console.error('Error deleting notification:', error);
      Alert.alert('Error', 'Failed to delete notification.');
    }
  };

  const handleTap = async (item) => {
    // Mark single notification as read on backend
    if (!item.isRead) {
      try {
        await api.patch(`/api/notifications/${item._id}/read`);
        setNotifications(prev => prev.map(n => n._id === item._id ? { ...n, isRead: true } : n));
      } catch (err) {
        console.warn('Failed to mark notification read:', err.message);
      }
    }

    // Handle navigation depending on payload
    const { screen, jobId, bookingId } = item.data || {};
    if (screen) {
      try {
        navigation.navigate(screen, { jobId, bookingId });
      } catch (err) {
        console.warn('Notification navigation failed:', err.message);
      }
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'job_applied':
        return <Ionicons name="people" size={20} color={COLORS.primary} />;
      case 'job_accepted':
        return <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />;
      case 'job_rejected':
        return <Ionicons name="close-circle" size={20} color={COLORS.error} />;
      case 'payment_received':
        return <Ionicons name="cash" size={20} color="#2ECC71" />;
      case 'payment_sent':
        return <Ionicons name="arrow-up-circle" size={20} color={COLORS.primary} />;
      case 'payment_failed':
        return <Ionicons name="alert-circle" size={20} color={COLORS.error} />;
      case 'new_message':
        return <Ionicons name="chatbubble-ellipses" size={20} color="#5DCAA5" />;
      case 'job_reminder':
        return <Ionicons name="time" size={20} color={COLORS.warning} />;
      case 'inactivity_reminder':
        return <Ionicons name="sparkles" size={20} color="#E8C97A" />;
      default:
        return <Ionicons name="notifications" size={20} color={COLORS.primary} />;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        
        {notifications.some(n => !n.isRead) ? (
          <TouchableOpacity 
            style={styles.markAllBtn} 
            onPress={handleMarkAllRead}
            disabled={markingAll}
          >
            <Text style={styles.markAllText}>{markingAll ? '...' : 'Mark all read'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 60 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {notifications.length === 0 && !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No notifications yet</Text>
            <Text style={styles.emptySubText}>We'll alert you when something important happens.</Text>
          </View>
        )}

        {notifications.map((item) => {
          const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) : 'Just now';

          return (
            <View 
              key={item._id} 
              style={[styles.notifCard, !item.isRead && styles.notifUnread]}
            >
              <TouchableOpacity 
                style={styles.notifPressArea}
                onPress={() => handleTap(item)}
                activeOpacity={0.8}
              >
                <View style={styles.iconContainer}>
                  {getIcon(item.type)}
                </View>
                
                <View style={styles.notifContent}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.notifTitle, !item.isRead && styles.textBold]}>{item.title}</Text>
                    <Text style={styles.notifTime}>{dateStr}</Text>
                  </View>
                  <Text style={styles.notifBody}>{item.body}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.deleteBtn}
                onPress={() => handleDelete(item._id)}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          );
        })}

        {loading && (
          <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
        )}

        {page < totalPages && !loading && (
          <TouchableOpacity 
            style={styles.loadMoreBtn}
            onPress={() => fetchNotifications(page + 1, true)}
          >
            <Text style={styles.loadMoreText}>Load More</Text>
          </TouchableOpacity>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  backBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  markAllBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  markAllText: { color: COLORS.primary, fontSize: 13, fontWeight: '600' },
  scrollContent: { paddingBottom: 20 },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 120,
    paddingHorizontal: 20,
  },
  emptyText: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginTop: 16 },
  emptySubText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, textAlign: 'center' },
  notifCard: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  notifUnread: {
    backgroundColor: COLORS.card + '30', // Subtle background hint for unread
  },
  notifPressArea: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notifContent: { flex: 1, marginRight: 8 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  notifTitle: { fontSize: 14, color: COLORS.textSecondary },
  textBold: { fontWeight: '700', color: COLORS.white },
  notifTime: { fontSize: 11, color: COLORS.textMuted },
  notifBody: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 18 },
  deleteBtn: {
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadMoreBtn: {
    margin: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    backgroundColor: COLORS.card,
  },
  loadMoreText: { color: COLORS.primary, fontWeight: 'bold', fontSize: 14 }
});