import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet,
  TextInput, Alert, ActivityIndicator, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

const UPI_APPS = [
  { id: '1', name: 'Google Pay', icon: require('../../../assets/gpay.png') },
  { id: '2', name: 'PhonePe', icon: require('../../../assets/phonepe.png') },
  { id: '3', name: 'Paytm', icon: require('../../../assets/paytm.png') },
];

export default function WorkerPaymentScreen({ navigation }) {
  const [selectedUpi, setSelectedUpi] = useState('1');
  const [upiId, setUpiId] = useState('suresh@upi');
  const [editingUpi, setEditingUpi] = useState(false);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/payments');
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments:', error);
      Alert.alert('Error', 'Failed to fetch payments history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const totalEarned = payments.reduce((sum, p) => sum + (p.status === 'Paid' ? (p.amount || 0) : 0), 0);
  const pendingClearance = payments.reduce((sum, p) => sum + (p.status === 'Pending' ? (p.amount || 0) : 0), 0);
  const availableBalance = totalEarned;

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
          <Text style={styles.headerTitle}>Payments</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
          <Text style={styles.balanceAmount}>₹{availableBalance.toLocaleString()}</Text>
          <Text style={styles.balanceSub}>₹{pendingClearance} pending clearance</Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatVal}>₹{totalEarned.toLocaleString()}</Text>
              <Text style={styles.balanceStatLabel}>Total Earned</Text>
            </View>
            <View style={styles.balanceDivider} />
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatVal}>₹{pendingClearance.toLocaleString()}</Text>
              <Text style={styles.balanceStatLabel}>Pending</Text>
            </View>
            <View style={styles.balanceDivider} />
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatVal}>₹0</Text>
              <Text style={styles.balanceStatLabel}>Withdrawn</Text>
            </View>
          </View>
        </View>

        {/* UPI Setup */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.upiCard}>
            <Text style={styles.upiTitle}>Select UPI App</Text>
            <View style={styles.upiApps}>
              {UPI_APPS.map((app) => (
                <TouchableOpacity
                  key={app.id}
                  style={[
                    styles.upiApp,
                    selectedUpi === app.id && styles.upiAppActive
                  ]}
                  onPress={() => setSelectedUpi(app.id)}
                >
                  <Image source={app.icon} style={{ width: 32, height: 32, resizeMode: 'contain', marginBottom: 8 }} />
                  <Text style={styles.upiAppName}>{app.name}</Text>
                  {selectedUpi === app.id && (
                    <Ionicons name="checkmark" size={16} color={COLORS.primary} style={{ marginTop: 2 }} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.upiIdLabel}>Your UPI ID</Text>
            {editingUpi ? (
              <View style={styles.upiEditRow}>
                <TextInput
                  style={styles.upiInput}
                  value={upiId}
                  onChangeText={setUpiId}
                  placeholder="Enter UPI ID"
                  placeholderTextColor={COLORS.textSecondary}
                  autoFocus
                />
                <TouchableOpacity
                  style={styles.upiSaveBtn}
                  onPress={() => setEditingUpi(false)}
                >
                  <Text style={styles.upiSaveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.upiIdRow}
                onPress={() => setEditingUpi(true)}
              >
                <Text style={styles.upiIdText}>{upiId}</Text>
                <Text style={styles.upiEditText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Withdraw Button */}
        <View style={styles.withdrawSection}>
          <TouchableOpacity style={styles.withdrawBtn} onPress={() => Alert.alert('Success', 'Withdrawal request submitted!')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="cash-outline" size={18} color={COLORS.white} />
              <Text style={styles.withdrawBtnText}>Withdraw ₹{availableBalance.toLocaleString()}</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.withdrawNote}>
            Amount will be credited within 24 hours
          </Text>
        </View>

        {/* Payment History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          {payments.length === 0 && (
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginVertical: 20 }}>
              No payments received yet.
            </Text>
          )}
          {payments.map((pay) => {
            const dateStr = pay.createdAt ? new Date(pay.createdAt).toLocaleDateString() : 'Today';
            const displayStatus = pay.status === 'Paid' ? 'Received' : 'Pending';
            return (
              <View key={pay._id} style={styles.payItem}>
                <View style={styles.payIcon}>
                  <Ionicons name="ribbon-outline" size={20} color={COLORS.white} />
                </View>
                <View style={styles.payInfo}>
                  <Text style={styles.payTitle}>{pay.booking?.job?.title || 'Job Service'}</Text>
                  <Text style={styles.payMeta}>
                    {pay.owner?.businessName || pay.owner?.name || 'Employer'} • {dateStr}
                  </Text>
                </View>
                <View style={styles.payRight}>
                  <Text style={styles.payAmount}>+₹{pay.amount}</Text>
                  <View style={[
                    styles.payStatus,
                    displayStatus === 'Received' ? styles.statusReceived : styles.statusPending
                  ]}>
                    <Text style={[
                      styles.payStatusText,
                      displayStatus === 'Received' ? styles.statusReceivedText : styles.statusPendingText
                    ]}>
                      {displayStatus}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Invoice */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.invoiceBtn}>
            <Ionicons name="document-text-outline" size={22} color={COLORS.textSecondary} />
            <Text style={styles.invoiceBtnText}>Download Invoice / Statement</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 20,
    color: COLORS.white,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  balanceCard: {
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 22,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 10,
    color: COLORS.primary,
    letterSpacing: 1.5,
    fontWeight: '600',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 44,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 4,
  },
  balanceSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
  balanceRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  balanceStat: { alignItems: 'center' },
  balanceStatVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  balanceStatLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  balanceDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 12,
  },
  upiCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  upiTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  upiApps: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  upiApp: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 4,
  },
  upiAppActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#1A1A2E',
  },
  upiAppIcon: { fontSize: 22 },
  upiAppName: {
    fontSize: 10,
    color: COLORS.white,
    fontWeight: '500',
    textAlign: 'center',
  },
  upiCheckmark: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  upiIdLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
    fontWeight: '500',
  },
  upiIdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  upiIdText: {
    fontSize: 15,
    color: COLORS.white,
    fontWeight: '500',
  },
  upiEditText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  upiEditRow: {
    flexDirection: 'row',
    gap: 8,
  },
  upiInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    color: COLORS.white,
    fontSize: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  upiSaveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiSaveBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  withdrawSection: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  withdrawBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 8,
  },
  withdrawBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  withdrawNote: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  payItem: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payIconText: { fontSize: 20 },
  payInfo: { flex: 1 },
  payTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.white,
    marginBottom: 3,
  },
  payMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  payRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  payAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#5DCAA5',
  },
  payStatus: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  statusReceived: {
    backgroundColor: '#0A2018',
  },
  statusPending: {
    backgroundColor: '#2A1A00',
  },
  payStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  statusReceivedText: {
    color: '#5DCAA5',
  },
  statusPendingText: {
    color: '#F5A623',
  },
  invoiceBtn: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  invoiceIcon: { fontSize: 22 },
  invoiceBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.white,
  },
  invoiceArrow: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
});

