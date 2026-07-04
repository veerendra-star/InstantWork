import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

const STATIC_JOBS = [];

export default function ManageJobsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('all');
  const [liveJobs, setLiveJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchMyJobs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/jobs/my');
      setLiveJobs(response.data);
    } catch (error) {
      console.error('Error fetching owner jobs:', error);
      Alert.alert('Error', 'Failed to fetch your jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyJobs();
  }, []);

  const handleDeleteLive = (jobId, jobTitle) => {
    Alert.alert(
      'Delete Job',
      `Are you sure you want to delete "${jobTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.delete(`/api/jobs/${jobId}`);
              Alert.alert('Success', 'Job deleted successfully.');
              await fetchMyJobs();
            } catch (error) {
              console.error('Error deleting job:', error);
              Alert.alert('Error', 'Failed to delete job.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteStatic = (jobId, jobTitle) => {
    Alert.alert('Info', 'Demo/static jobs cannot be deleted.');
  };

  const handleViewWorkerProfile = (job, applicant) => {
    if (!applicant || !applicant.worker) return;
    navigation.navigate('WorkerPublicProfile', {
      application: {
        id: applicant._id,
        jobId: job._id,
        jobTitle: job.title,
        workerId: applicant.worker?._id || applicant.worker,
        workerName: applicant.worker?.name || 'Worker',
        workerSkill: applicant.worker?.skills?.join(', ') || 'General',
        workerRating: applicant.worker?.rating || '0.0',
        workerJobs: applicant.worker?.jobsDone || 0,
        workerLoc: applicant.worker?.location || 'Location not set',
        status: applicant.status?.toLowerCase(),
      }
    });
  };

  const handleAcceptApplicant = async (job, applicant) => {
    try {
      setLoading(true);
      const workerId = applicant.worker?._id || applicant.worker;
      const response = await api.post('/api/bookings', {
        jobId: job._id,
        workerId: workerId,
      });
      const booking = response.data;
      Alert.alert('Success', 'Application accepted successfully!');
      
      navigation.navigate('AcceptedWorker', {
        workerName: applicant.worker?.name || 'Worker',
        workerSkill: applicant.worker?.skills?.join(', ') || 'General',
        workerRating: applicant.worker?.rating || '0.0',
        jobTitle: job.title,
        applicationId: applicant._id,
        bookingId: booking._id,
      });
      
      await fetchMyJobs();
    } catch (error) {
      console.error('Error accepting applicant:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to accept applicant.');
    } finally {
      setLoading(false);
    }
  };

  const allJobs = liveJobs.map(j => ({
    ...j,
    date: j.createdAt ? new Date(j.createdAt).toLocaleDateString() : 'Today',
    isLive: true
  }));

  const filtered = allJobs.filter(j => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return j.status === 'Active';
    if (activeTab === 'closed') return j.status === 'Closed';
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
          <Text style={styles.headerTitle}>Manage Jobs</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('PostJob')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="add" size={16} color={COLORS.white} />
              <Text style={styles.addBtnText}>New</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{allJobs.length}</Text>
            <Text style={styles.statLabel}>Total Jobs</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{allJobs.filter(j => j.status === 'Active').length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{liveJobs.length}</Text>
            <Text style={styles.statLabel}>Live Posted</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {['all', 'active', 'closed'].map((tab) => (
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

        {/* Jobs List */}
        <View style={styles.section}>
          {filtered.length === 0 && (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No jobs found.</Text>
            </View>
          )}
          {filtered.map((job) => (
            <View key={job._id} style={[styles.jobCard, job.isLive && styles.jobCardLive]}>
              <View style={styles.jobTop}>
                <View style={[
                  styles.statusBadge,
                  job.status === 'Active' ? styles.statusActive : styles.statusClosed
                ]}>
                  <Text style={styles.statusText}>{job.status}</Text>
                </View>
                <View style={styles.rightTags}>
                  {job.isLive && (
                    <View style={styles.liveBadge}>
                      <Text style={styles.liveBadgeText}>LIVE</Text>
                    </View>
                  )}
                  <Text style={styles.jobPay}>{job.pay}</Text>
                </View>
              </View>

              <Text style={styles.jobTitle}>{job.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 }}>
                <Ionicons name="calendar-outline" size={13} color={COLORS.textSecondary} />
                <Text style={styles.jobMetaValue}>{job.date}</Text>
                <Text style={{ color: COLORS.textSecondary }}> • </Text>
                {job.applicants ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="people-outline" size={13} color={COLORS.textSecondary} />
                    <Text style={styles.jobMetaValue}>{job.applicants.length || 0} applicants</Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="construct-outline" size={13} color={COLORS.textSecondary} />
                    <Text style={styles.jobMetaValue}>{job.category || 'General'}</Text>
                  </View>
                )}
              </View>

              <View style={styles.jobActions}>
                {job.applicants && job.applicants.length > 0 ? (
                  <>
                    {/* View Applicant Profile */}
                    <TouchableOpacity 
                      style={styles.jobActionBtn}
                      onPress={() => handleViewWorkerProfile(job, job.applicants[0])}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="person-outline" size={14} color={COLORS.white} />
                        <Text style={styles.jobActionText}>View Profile</Text>
                      </View>
                    </TouchableOpacity>

                    {/* Accept / Accepted Status Badge */}
                    {job.applicants[0].status === 'Accepted' || job.status === 'Closed' ? (
                      <View style={styles.acceptedTag}>
                        <Ionicons name="checkmark-circle" size={14} color="#5DCAA5" />
                        <Text style={styles.acceptedTagText}>Accepted</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.acceptActionBtn}
                        onPress={() => handleAcceptApplicant(job, job.applicants[0])}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="checkmark" size={14} color={COLORS.white} />
                          <Text style={styles.jobActionText}>Accept</Text>
                        </View>
                      </TouchableOpacity>
                    )}
                  </>
                ) : (
                  <>
                    <View style={styles.noApplicantsTag}>
                      <Text style={styles.noApplicantsText}>No Applicants</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.jobActionBtnDanger}
                      onPress={() =>
                        job.isLive
                          ? handleDeleteLive(job._id, job.title)
                          : handleDeleteStatic(job._id, job.title)
                      }
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="trash-outline" size={14} color="#E5484D" />
                        <Text style={styles.jobActionTextDanger}>Delete</Text>
                      </View>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 60 }} />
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
    paddingTop: 52,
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
  addBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statVal: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  section: {
    marginHorizontal: 16,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  jobCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  jobCardLive: {
    borderColor: COLORS.primary,
  },
  jobTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    alignItems: 'center',
  },
  rightTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusActive: {
    backgroundColor: '#0A2018',
    borderWidth: 1,
    borderColor: '#5DCAA5',
  },
  statusClosed: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  liveBadge: {
    backgroundColor: COLORS.primary + '22',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  liveBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: 'bold',
  },
  jobPay: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 6,
  },
  jobMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 14,
  },
  jobMetaValue: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  jobActions: {
    flexDirection: 'row',
    gap: 8,
  },
  jobActionBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobActionText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  jobActionBtnDanger: {
    flex: 1,
    backgroundColor: '#2A0A0A',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5484D',
  },
  jobActionTextDanger: {
    color: '#E5484D',
    fontSize: 12,
    fontWeight: '600',
  },
  acceptActionBtn: {
    flex: 2,
    backgroundColor: '#0A2018',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#5DCAA5',
  },
  acceptedTag: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0A2018',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#5DCAA5',
  },
  acceptedTagText: {
    color: '#5DCAA5',
    fontSize: 12,
    fontWeight: 'bold',
  },
  noApplicantsTag: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noApplicantsText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
});
