import React from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

const JOBS = [
  { id: '1', title: 'Wedding Reception', location: 'Hyderabad', pay: '₹950', time: 'Today 6PM', category: 'Event' },
  { id: '2', title: 'Delivery Driver', location: 'Secunderabad', pay: '₹650', time: 'Tomorrow 9AM', category: 'Delivery' },
  { id: '3', title: 'Construction Helper', location: 'Kukatpally', pay: '₹750', time: 'Today 8AM', category: 'Labour' },
  { id: '4', title: 'Security Guard', location: 'Gachibowli', pay: '₹800', time: 'Tonight 10PM', category: 'Security' },
  { id: '5', title: 'Catering Staff', location: 'Banjara Hills', pay: '₹600', time: 'Today 4PM', category: 'Catering' },
];

const ACTIONS = [
  { icon: 'map-outline', label: 'Nearby', screen: 'NearbyJobs' },
  { icon: 'notifications-outline', label: 'Alerts', screen: 'NotificationsTab' },
  { icon: 'scan-outline', label: 'Scanner', screen: 'Scanner' },
  { icon: 'alert-circle-outline', label: 'SOS', screen: 'SOS' },
];

export default function HomeScreen({ navigation }) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.greeting}>Good Morning!</Text>
            <Ionicons name="hand-left" size={14} color="#F1C40F" />
          </View>
          <Text style={styles.name}>Ravi Kumar</Text>
        </View>
        <TouchableOpacity
          style={styles.sosBadge}
          onPress={() => navigation.navigate('SOS')}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="alert-circle" size={14} color={COLORS.white} />
            <Text style={styles.sosText}>SOS</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Earnings Banner */}
      <TouchableOpacity
        style={styles.earningsBanner}
        onPress={() => navigation.navigate('EarningsTab')}
        activeOpacity={0.9}
      >
        <View>
          <Text style={styles.earningsLabel}>This Week's Earnings</Text>
          <Text style={styles.earningsAmount}>₹12,400</Text>
          <Text style={styles.earningsChange}>↑ 18% from last week</Text>
        </View>
        <View style={styles.earningsIcon}>
          <Ionicons name="cash-outline" size={32} color={COLORS.white} />
        </View>
      </TouchableOpacity>

      {/* Quick Actions */}
      <View style={styles.actionsRow}>
        {ACTIONS.map((action) => (
          <TouchableOpacity
            key={action.label}
            style={styles.actionBtn}
            onPress={() => navigation.navigate(action.screen)}
          >
            <View style={styles.actionIconBox}>
              <Ionicons name={action.icon} size={24} color={COLORS.white} />
            </View>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Jobs List */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Available Jobs</Text>
        <Text style={styles.sectionCount}>{JOBS.length} jobs</Text>
      </View>

      {JOBS.map((job) => (
        <TouchableOpacity
          key={job.id}
          style={styles.jobCard}
          onPress={() => navigation.navigate('JobDetail', { job })}
          activeOpacity={0.8}
        >
          <View style={styles.jobTop}>
            <View style={styles.jobBadge}>
              <Text style={styles.jobBadgeText}>{job.category}</Text>
            </View>
            <Text style={styles.jobPay}>{job.pay}</Text>
          </View>
          <Text style={styles.jobTitle}>{job.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
            <Text style={styles.jobMeta}>{job.location} • </Text>
            <Ionicons name="time-outline" size={12} color={COLORS.textSecondary} />
            <Text style={styles.jobMeta}>{job.time}</Text>
          </View>
        </TouchableOpacity>
      ))}

      {/* Logout */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => navigation.replace('Login')}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="log-out-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.logoutText}>Logout</Text>
        </View>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 55,
  },
  greeting: { fontSize: 13, color: COLORS.textSecondary },
  name: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginTop: 2 },
  sosBadge: {
    backgroundColor: COLORS.error, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  sosText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  earningsBanner: {
    backgroundColor: COLORS.primary, marginHorizontal: 16,
    borderRadius: 20, padding: 22,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  earningsLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
  earningsAmount: { color: COLORS.white, fontSize: 34, fontWeight: 'bold' },
  earningsChange: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 4 },
  earningsIcon: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginHorizontal: 16, marginTop: 20, marginBottom: 8,
  },
  actionBtn: { alignItems: 'center', flex: 1 },
  actionIconBox: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: COLORS.card, justifyContent: 'center',
    alignItems: 'center', marginBottom: 6,
    borderWidth: 1, borderColor: COLORS.border,
  },
  actionIcon: { fontSize: 24 },
  actionLabel: { color: COLORS.textSecondary, fontSize: 11 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginHorizontal: 16,
    marginTop: 24, marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  sectionCount: { fontSize: 13, color: COLORS.textSecondary },
  jobCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16,
    marginBottom: 12, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: COLORS.border,
  },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  jobBadge: {
    backgroundColor: COLORS.primaryDark, borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  jobBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  jobPay: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 6 },
  jobMeta: { fontSize: 12, color: COLORS.textSecondary },
  logoutBtn: {
    margin: 16, padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', marginBottom: 40,
  },
  logoutText: { color: COLORS.textSecondary, fontSize: 14 },
});