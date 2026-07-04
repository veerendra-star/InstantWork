import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

export default function WorkerPublicProfileScreen({ navigation, route }) {
  const { application } = route.params || {};

  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(false);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    const fetchWorkerProfile = async () => {
      const workerId = application?.workerId;
      if (!workerId) return;
      try {
        setLoading(true);
        const res = await api.get(`/api/auth/profile/${workerId}`);
        setWorker(res.data);
      } catch (err) {
        console.warn('Failed to load worker profile:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkerProfile();
  }, [application?.workerId]);

  const handleAccept = async () => {
    if (!application?.jobId || !application?.workerId) {
      Alert.alert('Error', 'Missing application details.');
      return;
    }
    try {
      setAccepting(true);
      const response = await api.post('/api/bookings', {
        jobId: application.jobId,
        workerId: application.workerId,
      });
      Alert.alert('Success', 'Application accepted successfully!');
      navigation.goBack();
    } catch (error) {
      console.error('Error accepting application:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to accept application.');
    } finally {
      setAccepting(false);
    }
  };

  const workerName = worker?.name || application?.workerName || 'Worker';
  const workerRating = worker?.rating !== undefined ? worker.rating.toFixed(1) : (application?.workerRating || '0.0');
  const workerJobs = worker?.jobsDone !== undefined ? worker.jobsDone : (application?.workerJobs || 0);
  const workerLoc = worker?.location || application?.workerLoc || 'Location not set';
  const displaySkills = worker?.skills || (application?.workerSkill ? application.workerSkill.split(',') : []);
  const hasKyc = !!worker?.kycDocUrl;

  return (
    <View style={styles.container}>

      {/* Back Button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={20} color={COLORS.white} />
      </TouchableOpacity>

      {/* Centered Card */}
      <View style={styles.center}>
        <View style={styles.card}>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 40 }} />
          ) : (
            <>
              {/* Avatar */}
              <View style={styles.avatarWrapper}>
                {worker?.avatarUrl ? (
                  <Image source={{ uri: worker.avatarUrl }} style={styles.avatarImage} />
                ) : (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{workerName.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
              </View>

              {/* Worker Name */}
              <Text style={styles.workerName}>{workerName}</Text>
              <Text style={styles.role}>Field Worker</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', marginBottom: 12 }}>
                <Ionicons name="location" size={12} color={COLORS.textSecondary} />
                <Text style={styles.location}>{workerLoc}</Text>
              </View>

              {/* Verified Badge */}
              <View style={[styles.verifyBadge, !hasKyc && styles.verifyBadgePending]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons 
                    name={hasKyc ? "checkmark-circle" : "time-outline"} 
                    size={14} 
                    color={hasKyc ? "#5DCAA5" : "#F5A623"} 
                  />
                  <Text style={[styles.verifyText, !hasKyc && styles.verifyTextPending]}>
                    {hasKyc ? 'KYC Verified' : 'KYC Pending'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Stats Row */}
              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={styles.statVal}>{workerRating}</Text>
                    <Ionicons name="star" size={12} color="#F1C40F" />
                  </View>
                  <Text style={styles.statLabel}>Rating</Text>
                </View>
                <View style={styles.statSep} />
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{workerJobs}</Text>
                  <Text style={styles.statLabel}>Jobs Done</Text>
                </View>
                <View style={styles.statSep} />
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{displaySkills.length}</Text>
                  <Text style={styles.statLabel}>Skills Count</Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Skills */}
              <View style={styles.skillRow}>
                {displaySkills.length > 0 ? (
                  displaySkills.map((skill, i) => (
                    <View key={i} style={styles.skillChip}>
                      <Text style={styles.skillChipText}>{skill.trim()}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>No skills specified.</Text>
                )}
              </View>

              {/* Accept Button (Only show if not already accepted) */}
              {application?.status !== 'accepted' && (
                <TouchableOpacity 
                  style={styles.acceptBtn} 
                  onPress={handleAccept}
                  disabled={accepting}
                >
                  {accepting ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
                      <Text style={styles.acceptBtnText}>Accept Application</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}

              {/* Close Button */}
              <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
                <Text style={styles.closeBtnText}>Back to Applicants</Text>
              </TouchableOpacity>
            </>
          )}

        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  backBtn: {
    position: 'absolute', top: 52, left: 20, zIndex: 10,
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  card: {
    width: '100%', backgroundColor: COLORS.card, borderRadius: 24,
    padding: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
  },
  avatarWrapper: { marginBottom: 14 },
  avatarImage: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: COLORS.primary },
  avatar: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 26, fontWeight: 'bold', color: COLORS.white },
  workerName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginBottom: 4, textAlign: 'center' },
  role: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  location: { fontSize: 12, color: COLORS.textSecondary },
  verifyBadge: {
    backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, marginBottom: 18,
  },
  verifyBadgePending: { backgroundColor: '#2A1A00', borderColor: '#F5A623' },
  verifyText: { color: '#5DCAA5', fontSize: 12, fontWeight: '600' },
  verifyTextPending: { color: '#F5A623' },
  divider: { width: '100%', height: 1, backgroundColor: COLORS.border, marginBottom: 18 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginBottom: 18 },
  stat: { flex: 1, alignItems: 'center' },
  statSep: { width: 1, height: 32, backgroundColor: COLORS.border },
  statVal: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary, marginBottom: 3 },
  statLabel: { fontSize: 11, color: COLORS.textSecondary },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 },
  skillChip: {
    backgroundColor: COLORS.background, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: COLORS.primary + '66',
  },
  skillChipText: { color: COLORS.primary, fontSize: 12, fontWeight: '500' },
  acceptBtn: {
    width: '100%', borderRadius: 14, padding: 15,
    backgroundColor: COLORS.primary, alignItems: 'center', marginBottom: 12,
  },
  acceptBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
  closeBtn: {
    width: '100%', borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  closeBtnText: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' },
});
