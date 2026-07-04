import React from 'react';
import {
  View, Text, ScrollView, StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

const EARNINGS = [
  { day: 'Mon', amount: 800 },
  { day: 'Tue', amount: 1200 },
  { day: 'Wed', amount: 950 },
  { day: 'Thu', amount: 1500 },
  { day: 'Fri', amount: 2100 },
  { day: 'Sat', amount: 3200 },
  { day: 'Sun', amount: 2650 },
];

export default function EarningsScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <Ionicons name="cash" size={28} color={COLORS.primary} />
        <Text style={[styles.title, { marginBottom: 0 }]}>Earnings</Text>
      </View>

      <View style={styles.banner}>
        <Text style={styles.bannerLabel}>Total This Week</Text>
        <Text style={styles.bannerAmount}>₹12,400</Text>
      </View>

      <Text style={styles.sectionTitle}>Daily Breakdown</Text>
      {EARNINGS.map((e) => (
        <View key={e.day} style={styles.earningRow}>
          <Text style={styles.earningDay}>{e.day}</Text>
          <View style={styles.barBg}>
            <View style={[styles.bar, { width: `${(e.amount / 3200) * 100}%` }]} />
          </View>
          <Text style={styles.earningAmt}>₹{e.amount}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 24, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: 'bold', color: COLORS.white, marginBottom: 20 },
  banner: {
    backgroundColor: COLORS.primary, borderRadius: 16, padding: 20, marginBottom: 24,
  },
  bannerLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  bannerAmount: { color: COLORS.white, fontSize: 36, fontWeight: 'bold' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white, marginBottom: 16 },
  earningRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 14,
  },
  earningDay: { color: COLORS.white, width: 40, fontSize: 13 },
  barBg: {
    flex: 1, backgroundColor: COLORS.card,
    borderRadius: 4, height: 10, marginHorizontal: 10,
  },
  bar: { height: 10, backgroundColor: COLORS.primary, borderRadius: 4 },
  earningAmt: { color: COLORS.textSecondary, fontSize: 13, width: 60, textAlign: 'right' },
});