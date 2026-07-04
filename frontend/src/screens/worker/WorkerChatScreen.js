import React, { useState, useEffect, useContext } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function WorkerChatScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchChats = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/bookings');
      // Only keep bookings that are Accepted or Completed
      const activeBookings = response.data.filter(b => b.status === 'Accepted' || b.status === 'Completed');
      const mapped = activeBookings.map(b => {
        const lastMsgObj = b.messages && b.messages.length > 0 ? b.messages[b.messages.length - 1] : null;
        
        const isOwner = user?.role === 'owner';
        const name = isOwner 
          ? (b.worker?.name || 'Worker') 
          : (b.owner?.businessName || b.owner?.name || 'Employer');
          
        return {
          id: b._id,
          name,
          jobTitle: b.job?.title || 'Job Booking',
          lastMsg: lastMsgObj ? lastMsgObj.text : 'Click to start chatting!',
          time: lastMsgObj ? new Date(lastMsgObj.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          avatar: name.substring(0, 2).toUpperCase(),
          raw: b
        };
      });
      setChats(mapped);
    } catch (error) {
      console.error('Error fetching chats:', error);
      Alert.alert('Error', 'Failed to load conversations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchChats();
    });
    return unsubscribe;
  }, [navigation]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 10 }}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : chats.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No active chats found.</Text>
            <Text style={styles.emptySubText}>Chats will appear once an application is accepted.</Text>
          </View>
        ) : (
          chats.map((chat) => (
            <TouchableOpacity
              key={chat.id}
              style={styles.chatItem}
              onPress={() => navigation.navigate('ChatConversation', {
                bookingId: chat.id,
                workerName: chat.name,
                jobTitle: chat.jobTitle
              })}
              activeOpacity={0.85}
            >
              <View style={styles.chatAvatar}>
                <Text style={styles.chatAvatarText}>{chat.avatar}</Text>
              </View>
              <View style={styles.chatInfo}>
                <View style={styles.chatTop}>
                  <Text style={styles.chatName}>{chat.name}</Text>
                  <Text style={styles.chatTime}>{chat.time}</Text>
                </View>
                <View style={styles.chatBottom}>
                  <Text style={styles.chatLastMsg} numberOfLines={1}>
                    {chat.lastMsg}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 52,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  chatItem: {
    flexDirection: 'row', padding: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  chatAvatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  chatAvatarText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  chatInfo: { flex: 1 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  chatName: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  chatTime: { fontSize: 12, color: COLORS.textSecondary },
  chatBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatLastMsg: { fontSize: 14, color: COLORS.textSecondary, flex: 1, marginRight: 8 },
  emptyContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 120, paddingHorizontal: 20,
  },
  emptyText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  emptySubText: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' },
});
