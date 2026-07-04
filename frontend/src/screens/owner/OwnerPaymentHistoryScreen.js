import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

export default function OwnerPaymentHistoryScreen({ navigation }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/payments');
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments history:', error);
      Alert.alert('Error', 'Failed to load payment history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchPayments();
    });
    return unsubscribe;
  }, [navigation]);

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid':
        return {
          bg: COLORS.successBg || '#0A2018',
          border: COLORS.success || '#2ECC71',
          text: COLORS.success || '#2ECC71',
        };
      case 'pending':
        return {
          bg: COLORS.warningBg || '#2A1A00',
          border: COLORS.warning || '#F39C12',
          text: COLORS.warning || '#F39C12',
        };
      default:
        return {
          bg: 'rgba(229,72,77,0.1)',
          border: '#E5484D',
          text: '#E5484D',
        };
    }
  };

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
        <Text style={styles.headerTitle}>Sent Payments History</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* History List */}
      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : payments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No payments sent yet.</Text>
            <Text style={styles.emptySubText}>Sent payments will appear here in chronological order.</Text>
          </View>
        ) : (
          payments.map((item) => {
            const statusTheme = getStatusStyle(item.status);
            const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }) : 'Today';
            
            return (
              <View key={item._id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {item.worker?.name ? item.worker.name.charAt(0).toUpperCase() : 'W'}
                    </Text>
                  </View>
                  <View style={styles.titleCol}>
                    <Text style={styles.workerName}>{item.worker?.name || 'Worker'}</Text>
                    <Text style={styles.phoneText}>📞 {item.worker?.phone || 'N/A'}</Text>
                    <Text style={styles.upiText}>🔑 {item.upiId || 'UPI payment'}</Text>
                  </View>
                  <View style={styles.amountCol}>
                    <Text style={styles.payText}>-₹{item.amount}</Text>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: statusTheme.bg, borderColor: statusTheme.border }
                    ]}>
                      <Text style={[styles.statusText, { color: statusTheme.text }]}>
                        {item.status || 'Paid'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.cardFooter}>
                  <Text style={styles.dateText}>📅 {dateStr}</Text>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 100 }} />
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
    backgroundColor: COLORS.background,
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  listContent: { padding: 16 },
  emptyContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 120, paddingHorizontal: 20,
  },
  emptyText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  emptySubText: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.card, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'flex-start',
  },
  avatarCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  titleCol: { flex: 1, justifyContent: 'center' },
  workerName: { fontSize: 15, fontWeight: 'bold', color: COLORS.white, marginBottom: 2 },
  phoneText: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  upiText: { fontSize: 11, color: COLORS.textSecondary },
  amountCol: { alignItems: 'flex-end' },
  payText: { fontSize: 16, fontWeight: 'bold', color: '#E5484D', marginBottom: 6 },
  statusBadge: { borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontSize: 12, color: COLORS.textSecondary },
});
