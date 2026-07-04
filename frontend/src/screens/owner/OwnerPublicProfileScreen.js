import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export default function OwnerPublicProfileScreen({ navigation, route }) {
  const { job } = route.params || {};

  const ownerName = job?.owner?.businessName || job?.owner?.name || 'Owner';
  const avatarInitials = ownerName.substring(0, 2).toUpperCase();
  const ownerLoc = job?.owner?.location || 'Location not set';
  const ownerRating = job?.owner?.rating !== undefined ? job.owner.rating : 0;
  const ownerJobs = job?.owner?.jobsDone !== undefined ? job.owner.jobsDone : 0;
  const businessType = job?.owner?.businessType || 'General';
  const hasKyc = !!job?.owner?.kycDocUrl;

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={20} color={COLORS.white} />
      </TouchableOpacity>

      {/* Centered Card */}
      <View style={styles.center}>
        <View style={styles.card}>

          {/* Avatar */}
          <View style={styles.avatarWrapper}>
            {job?.owner?.avatarUrl ? (
              <Image source={{ uri: job.owner.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{avatarInitials}</Text>
              </View>
            )}
          </View>

          {/* Company Name */}
          <Text style={styles.companyName}>{ownerName}</Text>
          <Text style={styles.role}>Owner / Employer</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', marginBottom: 12 }}>
            <Ionicons name="location" size={12} color={COLORS.textSecondary} style={{ marginRight: 2 }} />
            <Text style={styles.location}>{ownerLoc}</Text>
          </View>

          {/* Verified */}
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
                <Text style={styles.statVal}>{ownerRating.toFixed(1)}</Text>
                <Ionicons name="star" size={12} color="#F1C40F" />
              </View>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>{ownerJobs}</Text>
              <Text style={styles.statLabel}>Jobs Posted</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.stat}>
              <Text style={styles.statVal} numberOfLines={1}>{businessType}</Text>
              <Text style={styles.statLabel}>Business Type</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Close Button */}
          <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.closeBtnText}>Back to Jobs</Text>
          </TouchableOpacity>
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
  companyName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginBottom: 4, textAlign: 'center' },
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
  closeBtn: {
    width: '100%', borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  closeBtnText: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' },
});
