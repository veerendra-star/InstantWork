import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

const PAYMENT_METHODS = [
  { id: '1', name: 'Google Pay', icon: 'https://img.icons8.com/color/48/google-pay.png' },
  { id: '2', name: 'PhonePe', icon: 'https://img.icons8.com/color/48/phonepe.png' },
  { id: '3', name: 'Paytm', icon: 'https://img.icons8.com/color/48/paytm.png' },
];

export default function WorkerEarningsScreen({ navigation }) {
  const [selectedMethod, setSelectedMethod] = useState('1');
  const [activeTab, setActiveTab] = useState('all');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/payments');
      setPayments(res.data);
    } catch (err) {
      console.error('Error fetching worker earnings:', err);
      Alert.alert('Error', 'Failed to fetch earnings history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  // Calculate dynamic metrics from real database payments
  const totalEarned = payments
    .filter(p => p.status === 'Paid')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const pendingEarned = payments
    .filter(p => p.status === 'Pending')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const totalJobs = payments.length;

  const filteredPayments = payments.filter(p => {
    if (activeTab === 'all') return true;
    if (activeTab === 'paid') return p.status === 'Paid';
    if (activeTab === 'pending') return p.status === 'Pending';
  });

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Earnings</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Total Card */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL EARNED THIS MONTH</Text>
          <Text style={styles.totalAmount}>₹{totalEarned.toLocaleString()}</Text>
          <Text style={styles.totalSub}>Directly linked to your active wallet</Text>

          {/* Simple Dynamic Bar Representation */}
          <View style={styles.barChart}>
            {[30, 45, 60, 80].map((h, i) => (
              <View key={i} style={styles.barItem}>
                <View style={[styles.bar, { height: Math.max(15, h * (totalEarned > 0 ? 1 : 0.2)), opacity: i === 3 ? 1 : 0.4 }]} />
                <Text style={styles.barLabel}>
                  {['W1', 'W2', 'W3', 'W4'][i]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>₹{totalEarned}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>₹{pendingEarned}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{totalJobs}</Text>
            <Text style={styles.statLabel}>Payouts</Text>
          </View>
        </View>

        {/* Withdraw Via */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Withdraw Via</Text>
          <View style={styles.paymentMethods}>
            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.payMethod,
                  selectedMethod === method.id && styles.payMethodActive
                ]}
                onPress={() => setSelectedMethod(method.id)}
              >
                <Image 
                  source={{ uri: method.icon }} 
                  style={{ width: 36, height: 36, resizeMode: 'contain', marginBottom: 8 }} 
                />
                <Text style={styles.payMethodName}>{method.name}</Text>
                {selectedMethod === method.id && (
                  <Ionicons name="checkmark" size={14} color={COLORS.primary} style={{ marginTop: 4 }} />
                )}
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity 
            style={[styles.withdrawBtn, totalEarned === 0 && styles.withdrawBtnDisabled]}
            disabled={totalEarned === 0}
            onPress={() => {
              const selectedApp = PAYMENT_METHODS.find(m => m.id === selectedMethod)?.name || 'UPI';
              Alert.alert('Withdrawal Initiated', `Your request to withdraw ₹${totalEarned} to ${selectedApp} is processing.`);
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="cash-outline" size={18} color={COLORS.white} />
              <Text style={styles.withdrawBtnText}>Withdraw ₹{totalEarned}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {['all', 'paid', 'pending'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Transactions / Payment History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
          ) : filteredPayments.length === 0 ? (
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginVertical: 20 }}>
              No real payouts recorded.
            </Text>
          ) : (
            filteredPayments.map((txn) => {
              const jobTitle = txn.booking?.job?.title || 'Job Service';
              const employerName = txn.owner?.name || 'Employer';
              const dateStr = txn.createdAt ? new Date(txn.createdAt).toLocaleDateString() : 'Today';
              
              return (
                <View key={txn._id} style={styles.txnItem}>
                  <View style={styles.txnIcon}>
                    <Ionicons name="cash-outline" size={20} color={COLORS.white} />
                  </View>
                  <View style={styles.txnInfo}>
                    <Text style={styles.txnTitle}>{jobTitle}</Text>
                    <Text style={styles.txnMeta}>
                      {employerName} • {dateStr}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.txnAmount}>+₹{txn.amount}</Text>
                    <Text style={[styles.statusText, txn.status === 'Paid' ? styles.statusPaid : styles.statusPending]}>
                      {txn.status}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 20 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  totalCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16, borderRadius: 20,
    padding: 22, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  totalLabel: { fontSize: 10, color: COLORS.primary, letterSpacing: 1.5, fontWeight: '600', marginBottom: 8 },
  totalAmount: { fontSize: 44, fontWeight: 'bold', color: COLORS.white, marginBottom: 4 },
  totalSub: { fontSize: 13, color: '#5DCAA5', marginBottom: 20 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 90 },
  barItem: { alignItems: 'center', gap: 6 },
  bar: { width: 36, backgroundColor: COLORS.primary, borderRadius: 6 },
  barLabel: { fontSize: 10, color: COLORS.textSecondary },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  statVal: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 11, color: COLORS.textSecondary },
  section: { marginHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 12 },
  paymentMethods: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  payMethod: { flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border },
  payMethodActive: { borderColor: COLORS.primary, backgroundColor: '#1A1A2E' },
  payMethodName: { fontSize: 11, fontWeight: '600', color: COLORS.white },
  withdrawBtn: { backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  withdrawBtnDisabled: { backgroundColor: COLORS.textMuted, opacity: 0.5 },
  withdrawBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: COLORS.card, borderRadius: 12, padding: 4, marginBottom: 16 },
  tab: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.white, fontWeight: 'bold' },
  txnItem: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  txnIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  txnInfo: { flex: 1 },
  txnTitle: { fontSize: 14, fontWeight: '500', color: COLORS.white, marginBottom: 3 },
  txnMeta: { fontSize: 12, color: COLORS.textSecondary },
  txnAmount: { fontSize: 16, fontWeight: 'bold', color: '#5DCAA5' },
  statusText: { fontSize: 10, fontWeight: 'bold', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statusPaid: { color: '#5DCAA5', backgroundColor: '#0A2018' },
  statusPending: { color: '#F5A623', backgroundColor: '#2A1A00' }
});
