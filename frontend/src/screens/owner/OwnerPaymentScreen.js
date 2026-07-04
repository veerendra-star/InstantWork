import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet,
  TextInput, Alert, ActivityIndicator, Image, Modal, Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

const UPI_APPS = [
  { id: '1', name: 'Google Pay', icon: 'https://img.icons8.com/color/48/google-pay.png', scheme: 'gpay://upi/pay' },
  { id: '2', name: 'PhonePe', icon: 'https://img.icons8.com/color/48/phonepe.png', scheme: 'phonepe://pay' },
  { id: '3', name: 'Paytm', icon: 'https://img.icons8.com/color/48/paytm.png', scheme: 'paytmmp://pay' },
];

export default function OwnerPaymentScreen({ navigation }) {
  const [selectedUpi, setSelectedUpi] = useState('1');
  const [activeTab, setActiveTab] = useState('all');
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  // Quick pay fields
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [upiId, setUpiId] = useState('');
  const [amount, setAmount] = useState('');

  // Rating & Review Modal fields
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [reviewedWorkerId, setReviewedWorkerId] = useState('');
  const [reviewedWorkerName, setReviewedWorkerName] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchPaymentData = async () => {
    try {
      setLoading(true);
      const [paymentsRes, bookingsRes] = await Promise.all([
        api.get('/api/payments'),
        api.get('/api/bookings')
      ]);
      setPayments(paymentsRes.data);
      setBookings(bookingsRes.data);
    } catch (error) {
      console.error('Error fetching payments details:', error);
      Alert.alert('Error', 'Failed to fetch payment details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const handleSendPayment = async () => {
    if (!selectedBookingId || !amount) {
      Alert.alert('Error', 'Please select a worker/booking and enter amount.');
      return;
    }

    const booking = bookings.find(b => b._id === selectedBookingId);
    if (!booking) {
      Alert.alert('Error', 'Selected booking not found.');
      return;
    }

    const workerId = booking.worker?._id || booking.worker;
    const workerName = booking.worker?.name || 'Worker';
    const jobTitle = booking.job?.title || 'Job Service';

    // 1. Generate standard UPI deep-link URL schema
    // Target UPI app can be launched generically via upi://pay, or custom app schema
    const cleanUpiId = upiId.trim() || `${booking.worker?.phone}@ybl`;
    const upiLink = `upi://pay?pa=${cleanUpiId}&pn=${encodeURIComponent(workerName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(jobTitle)}`;

    console.log('[UPI Intent] Launching link: ', upiLink);

    try {
      setLoading(true);

      // Attempt to launch the UPI payment sheet on a real phone
      const supported = await Linking.canOpenURL(upiLink);
      
      if (supported) {
        Alert.alert(
          'Processing UPI Payment',
          `Launching payment app for ₹${amount}. Once payment is complete, return to the app to log the transaction.`,
          [
            {
              text: 'Open Payment App',
              onPress: async () => {
                await Linking.openURL(upiLink);
                // Save payment on backend after app redirect/action
                await logPayment(workerId, workerName);
              }
            },
            {
              text: 'Cancel',
              style: 'cancel'
            }
          ]
        );
      } else {
        // Fallback: Simulator testing / no UPI apps installed
        console.warn('[UPI Intent] UPI links are not supported on this emulator/device. Simulating checkout...');
        await logPayment(workerId, workerName);
      }

    } catch (err) {
      console.error('[Payment Launch Error]', err.message);
      Alert.alert('Payment Error', 'Could not open UPI apps on this device.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to log payment record in DB and show rating modal
  const logPayment = async (workerId, workerName) => {
    try {
      await api.post('/api/payments', {
        bookingId: selectedBookingId,
        amount: parseFloat(amount),
        upiId: upiId || 'instantwork@upi',
      });
      
      // Save worker details to show in rating modal
      setReviewedWorkerId(workerId);
      setReviewedWorkerName(workerName);
      
      // Reset payment fields
      setAmount('');
      setUpiId('');
      
      // Open the Rating & Review modal
      setRatingModalVisible(true);
      
      fetchPaymentData();
    } catch (error) {
      console.error('Error logging payment:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save payment record.');
    }
  };

  const handleSubmitReview = async () => {
    try {
      setSubmittingReview(true);
      await api.post('/api/reviews', {
        bookingId: selectedBookingId,
        reviewedId: reviewedWorkerId,
        rating: ratingValue,
        reviewText: reviewText.trim()
      });

      Alert.alert('Thank You!', `Your review for ${reviewedWorkerName} has been submitted.`);
      
      // Reset review and selections
      setRatingModalVisible(false);
      setSelectedBookingId('');
      setRatingValue(5);
      setReviewText('');
    } catch (error) {
      console.error('Error submitting review:', error);
      Alert.alert('Error', 'Failed to submit rating/review. Try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Dynamic calculations
  const totalSpent = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const paidCount = payments.filter(p => p.status === 'Paid').length;
  const pendingCount = payments.filter(p => p.status === 'Pending').length;
  const totalWorkers = new Set(payments.map(p => p.worker?._id || p.worker)).size;

  const filtered = payments.filter(p => {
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
          <Text style={styles.headerTitle}>Payments</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>TOTAL SPENT THIS MONTH</Text>
          <Text style={styles.summaryAmount}>₹{totalSpent.toLocaleString()}</Text>
          <Text style={styles.summarySub}>Across {totalWorkers} workers</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryStat}>
              <Text style={styles.summaryStatVal}>{paidCount}</Text>
              <Text style={styles.summaryStatLabel}>Paid</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={styles.summaryStatVal}>{pendingCount}</Text>
              <Text style={styles.summaryStatLabel}>Pending</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={styles.summaryStatVal}>{totalWorkers}</Text>
              <Text style={styles.summaryStatLabel}>Workers</Text>
            </View>
          </View>
        </View>

        {/* Pay Via */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pay Via</Text>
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
                <Image source={{ uri: app.icon }} style={{ width: 40, height: 40, resizeMode: 'contain', marginBottom: 8 }} />
                <Text style={styles.upiName}>{app.name}</Text>
                {selectedUpi === app.id && (
                  <Ionicons name="checkmark" size={16} color={COLORS.primary} style={{ marginTop: 2 }} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Quick Pay */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Pay to Worker</Text>
          <View style={styles.quickPayCard}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 8 }}>Select Hired Worker:</Text>
            {bookings.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {bookings.map(b => (
                  <TouchableOpacity
                    key={b._id}
                    style={[
                      styles.workerChip,
                      selectedBookingId === b._id && styles.workerChipActive
                    ]}
                    onPress={() => {
                      setSelectedBookingId(b._id);
                      setUpiId(b.worker?.phone + '@ybl' || '');
                    }}
                  >
                    <Text style={[styles.workerChipText, selectedBookingId === b._id && styles.workerChipTextActive]}>
                      {b.worker?.name || 'Worker'} ({b.job?.title?.substring(0, 10)})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 12 }}>
                No active hired workers to pay.
              </Text>
            )}
            <TextInput
              style={styles.quickPayInput}
              placeholder="UPI ID (Optional, defaults to phone@upi)"
              placeholderTextColor={COLORS.textSecondary}
              value={upiId}
              onChangeText={setUpiId}
            />
            <TextInput
              style={styles.quickPayInput}
              placeholder="Amount (₹)"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TouchableOpacity style={styles.quickPayBtn} onPress={handleSendPayment}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="send" size={16} color={COLORS.white} />
                <Text style={styles.quickPayBtnText}>Send Payment</Text>
              </View>
            </TouchableOpacity>
          </View>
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

        {/* Payment History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          {filtered.length === 0 && (
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginVertical: 20 }}>
              No payments logged.
            </Text>
          )}
          {filtered.map((pay) => {
            const avatar = pay.worker?.name ? pay.worker.name.charAt(0).toUpperCase() : 'W';
            const dateStr = pay.createdAt ? new Date(pay.createdAt).toLocaleDateString() : 'Today';
            return (
              <View key={pay._id} style={styles.payItem}>
                <View style={styles.payAvatar}>
                  <Text style={styles.payAvatarText}>{avatar}</Text>
                </View>
                <View style={styles.payInfo}>
                  <Text style={styles.payWorker}>{pay.worker?.name || 'Worker'}</Text>
                  <Text style={styles.payMeta}>
                    {pay.booking?.job?.title || 'Job Service'} • {dateStr}
                  </Text>
                </View>
                <View style={styles.payRight}>
                  <Text style={styles.payAmount}>-₹{pay.amount}</Text>
                  <View style={[
                    styles.payStatus,
                    pay.status === 'Paid' ? styles.statusPaid : styles.statusPending
                  ]}>
                    <Text style={[
                      styles.payStatusText,
                      pay.status === 'Paid' ? styles.statusPaidText : styles.statusPendingText
                    ]}>
                      {pay.status}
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
            <Ionicons name="receipt-outline" size={22} color={COLORS.textSecondary} />
            <Text style={styles.invoiceBtnText}>Download Invoice / Statement</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Ratings & Review Dialog Modal */}
      <Modal
        visible={ratingModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setRatingModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Rate and Review Worker</Text>
            <Text style={styles.modalSubtitle}>How was your service with {reviewedWorkerName}?</Text>

            {/* Stars selection row */}
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRatingValue(star)}>
                  <Ionicons
                    name={star <= ratingValue ? "star" : "star-outline"}
                    size={36}
                    color={star <= ratingValue ? "#F1C40F" : COLORS.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.reviewInput}
              placeholder="Leave a comment about the worker's performance (optional)"
              placeholderTextColor={COLORS.textSecondary}
              multiline={true}
              value={reviewText}
              onChangeText={setReviewText}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity 
                style={styles.skipBtn} 
                onPress={() => {
                  setRatingModalVisible(false);
                  setSelectedBookingId('');
                  setRatingValue(5);
                  setReviewText('');
                }}
                disabled={submittingReview}
              >
                <Text style={styles.skipBtnText}>Skip</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.submitBtn} 
                onPress={handleSubmitReview}
                disabled={submittingReview}
              >
                {submittingReview ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.submitBtnText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  summaryCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16, borderRadius: 20,
    padding: 22, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  summaryLabel: { fontSize: 10, color: COLORS.primary, letterSpacing: 1.5, fontWeight: '600', marginBottom: 8 },
  summaryAmount: { fontSize: 44, fontWeight: 'bold', color: COLORS.white, marginBottom: 4 },
  summarySub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 20 },
  summaryRow: {
    flexDirection: 'row', width: '100%', justifyContent: 'space-around', paddingTop: 16,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  summaryStat: { alignItems: 'center' },
  summaryStatVal: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  summaryStatLabel: { fontSize: 11, color: COLORS.textSecondary },
  summaryDivider: { width: 1, backgroundColor: COLORS.border },
  section: { marginHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 12 },
  upiApps: { flexDirection: 'row', gap: 10 },
  upiApp: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border, gap: 4,
  },
  upiAppActive: { borderColor: COLORS.primary, backgroundColor: '#1A1A2E' },
  upiName: { fontSize: 10, color: COLORS.white, fontWeight: '500', textAlign: 'center' },
  quickPayCard: {
    backgroundColor: COLORS.card, borderRadius: 18, padding: 18,
    borderWidth: 1, borderColor: COLORS.border, gap: 12,
  },
  quickPayInput: {
    backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: 14, color: COLORS.white, fontSize: 14,
  },
  quickPayBtn: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 15, alignItems: 'center' },
  quickPayBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: COLORS.card, borderRadius: 12, padding: 4, marginBottom: 16 },
  tab: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.white, fontWeight: 'bold' },
  payItem: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  payAvatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  payAvatarText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
  payInfo: { flex: 1 },
  payWorker: { fontSize: 14, fontWeight: '500', color: COLORS.white, marginBottom: 3 },
  payMeta: { fontSize: 12, color: COLORS.textSecondary },
  payRight: { alignItems: 'flex-end', gap: 4 },
  payAmount: { fontSize: 15, fontWeight: 'bold', color: '#E5484D' },
  payStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusPaid: { backgroundColor: '#0A2018' },
  statusPending: { backgroundColor: '#2A1A00' },
  payStatusText: { fontSize: 10, fontWeight: '600' },
  statusPaidText: { color: '#5DCAA5' },
  statusPendingText: { color: '#F5A623' },
  invoiceBtn: {
    backgroundColor: COLORS.card, borderRadius: 14, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  invoiceBtnText: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.white },
  workerChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18,
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, marginRight: 8,
  },
  workerChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  workerChipText: { color: COLORS.textSecondary, fontSize: 12 },
  workerChipTextActive: { color: COLORS.white, fontWeight: 'bold' },
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: COLORS.card, borderRadius: 20, width: '88%', padding: 24, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white, marginBottom: 6 },
  modalSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 20 },
  starsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  reviewInput: {
    backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: 14, color: COLORS.white, fontSize: 14, width: '100%',
    height: 90, textAlignVertical: 'top', marginBottom: 20,
  },
  modalBtns: { flexDirection: 'row', gap: 12, width: '100%' },
  skipBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  skipBtnText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '600' },
  submitBtn: { flex: 2, padding: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  submitBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
});
