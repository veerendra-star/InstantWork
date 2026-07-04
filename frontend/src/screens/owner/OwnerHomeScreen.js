import React, { useState, useEffect, useContext } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function OwnerHomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      const [jobsRes, paymentsRes] = await Promise.all([
        api.get('/api/jobs/my'),
        api.get('/api/payments')
      ]);
      setJobs(jobsRes.data);
      setPayments(paymentsRes.data);
    } catch (error) {
      console.error('Error fetching owner home details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchHomeData();
    });
    return unsubscribe;
  }, [navigation]);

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
      
      await fetchHomeData();
    } catch (error) {
      console.error('Error accepting applicant:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to accept applicant.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteJob = (jobId, jobTitle) => {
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
              await fetchHomeData();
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

  // Calculations
  const activeJobs = jobs.filter(j => j.status?.toLowerCase() === 'open' || j.status?.toLowerCase() === 'active').length;
  const totalApplicants = jobs.reduce((sum, j) => sum + (j.applicants ? j.applicants.length : 0), 0);
  const totalSpent = payments.reduce((sum, p) => sum + (p.status === 'Paid' ? p.amount : 0), 0);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.greeting}>Good Morning!</Text>
              <Ionicons name="hand-left" size={14} color="#F1C40F" />
            </View>
            <Text style={styles.name}>{user?.businessName || user?.name || 'Owner'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
              <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{user?.location || 'Hubballi, Karnataka'}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{activeJobs}</Text>
            <Text style={styles.statLabel}>Active Jobs</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalApplicants}</Text>
            <Text style={styles.statLabel}>Applicants</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹{totalSpent >= 1000 ? `${(totalSpent / 1000).toFixed(1)}K` : totalSpent}</Text>
            <Text style={styles.statLabel}>Spent</Text>
          </View>
        </View>

        {/* Post Job Button */}
        <TouchableOpacity
          style={styles.postJobBtn}
          onPress={() => navigation.navigate('PostJob')}
          activeOpacity={0.9}
        >
          <Ionicons name="add-circle" size={28} color={COLORS.white} />
          <View style={{ flex: 1 }}>
            <Text style={styles.postJobTitle}>Post a New Job</Text>
            <Text style={styles.postJobDesc}>Find workers instantly</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
        </TouchableOpacity>

        {/* Posted Jobs */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Posted Jobs</Text>
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>{jobs.length} Jobs</Text>
          </View>
        </View>

        {loading && jobs.length === 0 ? (
          <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
        ) : jobs.length === 0 ? (
          <Text style={{ color: COLORS.textSecondary, padding: 20, textAlign: 'center' }}>
            No jobs posted yet. Click above to post one!
          </Text>
        ) : (
          jobs.map((job) => (
            <View key={job._id} style={styles.jobCard}>
              <View style={styles.jobTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[
                    styles.statusBadge,
                    job.status?.toLowerCase() === 'open' || job.status?.toLowerCase() === 'active'
                      ? styles.statusActive
                      : styles.statusClosed
                  ]}>
                    <Text style={styles.statusText}>{job.status || 'Active'}</Text>
                  </View>
                  <Text style={styles.jobPay}>₹{job.pay}/day</Text>
                </View>
                
                {/* Delete Job Post button on top right */}
                <TouchableOpacity 
                  onPress={() => handleDeleteJob(job._id, job.title)}
                  style={styles.cardDeleteBtn}
                >
                  <Ionicons name="trash-outline" size={18} color="#E5484D" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.jobTitle}>{job.title}</Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 }}>
                <Ionicons name="calendar-outline" size={13} color={COLORS.textSecondary} />
                <Text style={styles.jobMetaValue}>{job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'Today'}</Text>
                <Text style={{ color: COLORS.textSecondary }}> • </Text>
                <Ionicons name="people-outline" size={13} color={COLORS.textSecondary} />
                <Text style={styles.jobMetaValue}>
                  {job.applicants ? job.applicants.length : 0} applicants
                </Text>
              </View>

              {/* Action buttons directly on the home card */}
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

                    {/* Accept / Hired Tag */}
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
                  <View style={styles.noApplicantsTag}>
                    <Text style={styles.noApplicantsText}>No Applicants Yet</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}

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
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingTop: 20,
  },
  greeting: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.white,
    marginTop: 2,
  },
  location: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBtnText: { fontSize: 18 },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  postJobBtn: {
    backgroundColor: COLORS.primary,
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 14,
  },
  postJobIcon: { fontSize: 28 },
  postJobTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  postJobDesc: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  postJobArrow: {
    fontSize: 20,
    color: COLORS.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  seeAll: {
    color: COLORS.primary,
    fontSize: 13,
  },
  jobCard: {
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  jobTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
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
    color: COLORS.white,
    fontSize: 11,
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
  jobApplicants: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  jobMetaValue: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  newBadge: {
    backgroundColor: COLORS.primary + '22',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  newBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: 'bold',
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
  cardDeleteBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

