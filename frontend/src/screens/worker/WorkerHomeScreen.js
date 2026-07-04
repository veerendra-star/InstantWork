import React, { useState, useEffect, useContext, useRef } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

const STATIC_JOBS = []; // Removed mock static jobs

export default function WorkerHomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [newJobs, setNewJobs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dismissedIds, setDismissedIds] = useState([]);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      const [jobsRes, paymentsRes, bookingsRes] = await Promise.all([
        api.get('/api/jobs'),
        api.get('/api/payments').catch(() => ({ data: [] })),
        api.get('/api/bookings').catch(() => ({ data: [] }))
      ]);
      setNewJobs(jobsRes.data);
      setPayments(paymentsRes.data);
    } catch (error) {
      console.error('Error fetching worker dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeData();

    const unsubscribe = navigation.addListener('focus', () => {
      fetchHomeData();
    });

    return () => {
      unsubscribe();
    };
  }, [navigation]);

  const visibleNewJobs = newJobs.filter(j => {
    const hasApplied = j.applicants?.some(a => {
      const applicantId = a.worker?._id || a.worker;
      return applicantId?.toString() === (user?._id?.toString() || user?.id?.toString());
    });
    return !hasApplied && !dismissedIds.includes(j._id);
  });

  const handleView = (job) => {
    navigation.navigate('OwnerPublicProfile', { job });
  };

  const handleApply = async (job) => {
    try {
      setLoading(true);
      await api.post(`/api/jobs/${job._id}/apply`);
      Alert.alert('Applied!', 'Your application has been sent to the employer.');
      await fetchHomeData();
    } catch (error) {
      console.error('Error applying to job:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to apply to job.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = (jobId) => {
    setDismissedIds(prev => [...prev, jobId]);
  };

  const totalEarned = payments.reduce((sum, p) => sum + (p.status === 'Paid' ? p.amount : 0), 0);
  const rating = user?.rating || '4.8';
  const jobsDone = user?.jobsDone || 0;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.greeting}>Good Morning</Text>
              <Ionicons name="hand-left-outline" size={14} color="#F1C40F" />
            </View>
            <Text style={styles.name}>{user?.name || 'Worker'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.location}>{user?.location || 'Dharwad, Karnataka'}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.white} />
              {visibleNewJobs.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{visibleNewJobs.length}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, styles.sosBtn]}
              onPress={() => navigation.navigate('SOS')}
            >
              <Ionicons name="warning-outline" size={20} color="#E5484D" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹{totalEarned.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Earned</Text>
          </View>
          <View style={styles.statCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={styles.statValue}>{rating}</Text>
              <Ionicons name="star" size={12} color="#F1C40F" />
            </View>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{jobsDone}</Text>
            <Text style={styles.statLabel}>Jobs Done</Text>
          </View>
        </View>



        {/* KYC Banner */}
        <TouchableOpacity style={styles.kycBanner} onPress={() => navigation.navigate('KYC')}>
          <Ionicons name="shield-checkmark-outline" size={28} color={COLORS.primary} style={{ marginRight: 12 }} />
          <View style={styles.kycInfo}>
            <Text style={styles.kycTitle}>Complete KYC Verification</Text>
            <Text style={styles.kycDesc}>Required to apply for jobs</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>

        {/* ── Available Jobs Nearby ── */}
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="briefcase" size={18} color={COLORS.white} />
            <Text style={styles.sectionTitle}>Available Jobs Nearby</Text>
          </View>
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>{newJobs.length} Jobs</Text>
          </View>
        </View>

        {visibleNewJobs.length === 0 ? (
          <View style={{ padding: 40, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="file-tray-outline" size={40} color={COLORS.textSecondary} style={{ marginBottom: 10 }} />
            <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>No jobs available at the moment.</Text>
          </View>
        ) : (
          visibleNewJobs.map((job) => {
            const isApplied = job.applicants?.some(
              a => a.worker === user?.id || a.worker?._id === user?.id
            );
            return (
              <View key={job._id} style={styles.jobCard}>
                <View style={styles.jobTop}>
                  <Text style={styles.jobTitle}>{job.title}</Text>
                  <Text style={styles.jobPay}>₹{job.pay}/day</Text>
                </View>

                <View style={styles.jobMeta}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{job.location}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="construct-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{job.category}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="people-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{job.workers || 1} slots</Text>
                  </View>
                </View>

                {job.description ? (
                  <Text style={styles.jobDesc} numberOfLines={2}>
                    {job.description}
                  </Text>
                ) : null}

                <View style={styles.jobActions}>
                  {/* View Owner Profile Button */}
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => handleView(job)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="person-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.viewBtnText}>View Profile</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Apply Button */}
                  <TouchableOpacity
                    style={[styles.applyBtn, isApplied && styles.applyBtnDone]}
                    onPress={() => handleApply(job)}
                    disabled={isApplied}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons 
                        name={isApplied ? 'checkmark-circle' : 'checkmark'} 
                        size={14} 
                        color={COLORS.white} 
                      />
                      <Text style={styles.applyBtnText}>
                        {isApplied ? 'Applied' : 'Apply Now'}
                      </Text>
                    </View>
                  </TouchableOpacity>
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
    alignItems: 'flex-start', padding: 20, paddingTop: 52,
  },
  greeting: { fontSize: 13, color: COLORS.textSecondary },
  name: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginTop: 2 },
  location: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  headerRight: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  sosBtn: { borderColor: '#E5484D' },
  iconBtnText: { fontSize: 18 },
  badge: {
    position: 'absolute', top: -4, right: -4,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: COLORS.white, fontSize: 10, fontWeight: 'bold' },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  statValue: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4 },
  kycBanner: {
    backgroundColor: COLORS.card, marginHorizontal: 16, borderRadius: 16,
    padding: 16, flexDirection: 'row', alignItems: 'center',
    marginBottom: 20, borderWidth: 1, borderColor: COLORS.primary,
  },
  kycIcon: { fontSize: 28, marginRight: 12 },
  kycInfo: { flex: 1 },
  kycTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
  kycDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  kycArrow: { fontSize: 20, color: COLORS.primary },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginHorizontal: 16, marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  seeAll: { color: COLORS.primary, fontSize: 13 },
  newBadge: {
    backgroundColor: '#E5484D22', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#E5484D',
  },
  newBadgeText: { color: '#E5484D', fontSize: 11, fontWeight: 'bold' },

  // Alert Card
  alertCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16, marginBottom: 14,
    borderRadius: 18, padding: 16, borderWidth: 1.5, borderColor: COLORS.primary,
  },
  alertTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  alertBadge: {
    backgroundColor: COLORS.primary + '22', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: COLORS.primary,
  },
  alertBadgeText: { color: COLORS.primary, fontSize: 10, fontWeight: 'bold' },
  dismissText: { color: COLORS.textSecondary, fontSize: 18, padding: 4 },
  alertTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white, marginBottom: 2 },
  alertEmployer: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 6 },
  alertMeta: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 6 },
  alertPay: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary, marginBottom: 6 },
  alertDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18, marginBottom: 10 },

  // Two action buttons
  alertActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  viewBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: COLORS.background, borderWidth: 1,
    borderColor: COLORS.primary, alignItems: 'center',
  },
  viewBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  applyAlertBtn: {
    flex: 1.5, paddingVertical: 12, borderRadius: 12,
    backgroundColor: COLORS.primary, alignItems: 'center',
  },
  applyAlertBtnDone: { backgroundColor: '#2A2A2A', borderWidth: 1, borderColor: '#5DCAA5' },
  applyAlertBtnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },

  // Static Job Cards
  jobCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16, marginBottom: 12,
    borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, flex: 1 },
  jobPay: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary },
  jobMeta: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  metaChip: {
    fontSize: 11, color: COLORS.textSecondary,
    backgroundColor: COLORS.background, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  spotsChip: { color: '#5DCAA5', backgroundColor: '#0A2018' },
  jobDesc: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 12, lineHeight: 18 },
  jobActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  applyBtn: { flex: 1.5, backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  applyBtnDone: { backgroundColor: '#1A3022', borderWidth: 1, borderColor: '#5DCAA5' },
  applyBtnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },

});