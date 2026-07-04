import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { Alert, ActivityIndicator } from 'react-native';

export default function OwnerApplicantsScreen({ navigation }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const [jobsRes, bookingsRes] = await Promise.all([
        api.get('/api/jobs/my'),
        api.get('/api/bookings')
      ]);
      
      const allApps = [];
      jobsRes.data.forEach(job => {
        if (job.applicants && job.applicants.length > 0) {
          job.applicants.forEach(app => {
            const workerId = app.worker?._id || app.worker;
            const matchingBooking = bookingsRes.data.find(
              b => b.job?._id === job._id && (b.worker?._id === workerId || b.worker === workerId)
            );
            
            allApps.push({
              id: app._id,
              jobId: job._id,
              jobTitle: job.title,
              workerId,
              workerName: app.worker?.name || 'Worker',
              workerSkill: app.worker?.skills?.join(', ') || 'General',
              workerRating: app.worker?.rating || '4.5',
              workerJobs: app.worker?.jobsDone || 0,
              workerLoc: app.worker?.location || 'Dharwad, Karnataka',
              status: app.status?.toLowerCase(),
              appliedAt: job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'Today',
              bookingId: matchingBooking?._id || null,
            });
          });
        }
      });
      setApplications(allApps);
    } catch (error) {
      console.error('Error fetching applications:', error);
      Alert.alert('Error', 'Failed to fetch applicants.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchApplications();
    });
    return unsubscribe;
  }, [navigation]);

  const handleView = (app) => {
    navigation.navigate('WorkerPublicProfile', { application: app });
  };

  const handleAccept = async (app) => {
    try {
      setLoading(true);
      const response = await api.post('/api/bookings', {
        jobId: app.jobId,
        workerId: app.workerId,
      });
      const booking = response.data;
      Alert.alert('Success', 'Application accepted successfully!');
      
      navigation.navigate('AcceptedWorker', {
        workerName: app.workerName,
        workerSkill: app.workerSkill,
        workerRating: app.workerRating,
        jobTitle: app.jobTitle,
        applicationId: app.id,
        bookingId: booking._id,
      });
    } catch (error) {
      console.error('Error accepting application:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to accept application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="people" size={20} color={COLORS.white} />
          <Text style={styles.headerTitle}>Job Applicants</Text>
        </View>
        {applications.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{applications.length}</Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
        {applications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="mail-open-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>No Applicants Yet</Text>
            <Text style={styles.emptyDesc}>
              Workers who apply for your jobs will appear here.
            </Text>
          </View>
        ) : (
          applications.map((app) => (
            <View
              key={app.id}
              style={[styles.card, app.status === 'accepted' && styles.cardAccepted]}
            >
              {app.status === 'accepted' ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.avatar, { width: 44, height: 44, borderRadius: 22 }]}>
                      <Text style={styles.avatarText}>{app.workerName?.charAt(0) || 'W'}</Text>
                    </View>
                    <View>
                      <Text style={styles.workerName}>{app.workerName}</Text>
                      <Text style={{ fontSize: 12, color: '#5DCAA5', fontWeight: 'bold', marginTop: 2 }}>● Accepted</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={{
                      backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5',
                      paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
                      flexDirection: 'row', alignItems: 'center', gap: 6
                    }}
                    onPress={() =>
                      navigation.navigate('AcceptedWorker', {
                        workerName: app.workerName,
                        workerSkill: app.workerSkill,
                        workerRating: app.workerRating,
                        jobTitle: app.jobTitle,
                        applicationId: app.id,
                        bookingId: app.bookingId,
                      })
                    }
                  >
                    <Ionicons name="chatbubbles" size={16} color="#5DCAA5" />
                    <Text style={{ color: '#5DCAA5', fontWeight: 'bold' }}>Chat</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={styles.cardHeader}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {app.workerName?.charAt(0) || 'W'}
                      </Text>
                    </View>
                    <View style={styles.workerInfo}>
                      <Text style={styles.workerName}>{app.workerName}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="construct-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.workerSkill}>{app.workerSkill}</Text>
                      </View>
                    </View>
                    <Text style={styles.applyTime}>{app.appliedAt}</Text>
                  </View>

                  {/* Stats */}
                  <View style={styles.statsRow}>
                    <View style={styles.stat}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={styles.statVal}>{app.workerRating}</Text>
                        <Ionicons name="star" size={12} color="#F1C40F" />
                      </View>
                      <Text style={styles.statLabel}>Rating</Text>
                    </View>
                    <View style={styles.statSep} />
                    <View style={styles.stat}>
                      <Text style={styles.statVal}>{app.workerJobs}</Text>
                      <Text style={styles.statLabel}>Jobs Done</Text>
                    </View>
                    <View style={styles.statSep} />
                    <View style={styles.stat}>
                      <Text style={styles.statVal} numberOfLines={1}>
                        {app.jobTitle?.length > 10
                          ? app.jobTitle.substring(0, 10) + '…'
                          : app.jobTitle}
                      </Text>
                      <Text style={styles.statLabel}>Applied For</Text>
                    </View>
                  </View>

                  {/* Buttons */}
                  <View style={styles.actionRow}>
                    {/* View Button */}
                    <TouchableOpacity
                      style={styles.viewBtn}
                      onPress={() => handleView(app)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="person-outline" size={16} color={COLORS.primary} />
                        <Text style={styles.viewBtnText}>View</Text>
                      </View>
                    </TouchableOpacity>

                    {/* Accept Button */}
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => handleAccept(app)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="checkmark" size={16} color={COLORS.white} />
                        <Text style={styles.acceptBtnText}>Accept</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    paddingTop: 52,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
    gap: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  countBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    width: 22, height: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  countText: { color: COLORS.white, fontSize: 12, fontWeight: 'bold' },
  listContent: { padding: 16, gap: 14 },
  emptyContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingTop: 100, gap: 10,
  },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  emptyDesc: {
    fontSize: 13, color: COLORS.textSecondary,
    textAlign: 'center', paddingHorizontal: 20,
  },
  card: {
    backgroundColor: COLORS.card, borderRadius: 20,
    padding: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  cardAccepted: { borderColor: '#5DCAA5' },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 14, gap: 12,
  },
  avatar: {
    width: 50, height: 50, borderRadius: 14,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  workerInfo: { flex: 1 },
  workerName: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 3 },
  workerSkill: { fontSize: 12, color: COLORS.textSecondary },
  applyTime: { fontSize: 11, color: COLORS.textSecondary },
  acceptedBadge: {
    backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5',
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
  },
  acceptedBadgeText: { color: '#5DCAA5', fontSize: 11, fontWeight: 'bold' },
  statsRow: {
    flexDirection: 'row', backgroundColor: COLORS.background,
    borderRadius: 14, padding: 12, marginBottom: 14, alignItems: 'center',
  },
  stat: { flex: 1, alignItems: 'center' },
  statSep: { width: 1, height: 28, backgroundColor: COLORS.border },
  statVal: { fontSize: 14, fontWeight: 'bold', color: COLORS.white, marginBottom: 2 },
  statLabel: { fontSize: 10, color: COLORS.textSecondary },
  actionRow: { flexDirection: 'row', gap: 10 },
  viewBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: COLORS.background, borderWidth: 1,
    borderColor: COLORS.primary, alignItems: 'center',
  },
  viewBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  acceptBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: COLORS.primary, alignItems: 'center',
  },
  acceptBtnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
  openChatBtn: {
    backgroundColor: '#0A2018', borderRadius: 12, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#5DCAA5',
  },
  openChatBtnText: { color: '#5DCAA5', fontSize: 15, fontWeight: '600' },
});
