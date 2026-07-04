import React, { useState } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet,
  SafeAreaView, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export default function JobDetailScreen({ navigation, route }) {
  const { job } = route.params || {
    job: {
      title: 'Wedding Reception',
      pay: '₹900',
      location: 'Palace Hall, Hubballi',
      distance: '2.3 km',
      type: 'Serving',
      spots: 4,
      date: 'May 12, 2025',
      time: '10:00 AM',
      food: true,
      stay: true,
      description: 'We need experienced serving staff for a grand wedding reception. 500+ guests expected.',
      employer: 'Ravi Caterers',
      employerRating: '4.7',
      employerJobs: 89,
    }
  };

  const [negotiate, setNegotiate] = useState(false);
  const [offer, setOffer] = useState('');

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.hero}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.heroTitle}>{job.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
            <Ionicons name="location" size={14} color={COLORS.textSecondary} />
            <Text style={[styles.heroLocation, { marginBottom: 0 }]}>{job.location}</Text>
          </View>
          <View style={styles.heroPayRow}>
            <Text style={styles.heroPay}>{job.pay}</Text>
            <Text style={styles.heroPayUnit}>/day</Text>
          </View>
        </View>

        <View style={styles.body}>

          {/* Detail Grid */}
          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Ionicons name="calendar" size={14} color={COLORS.white} />
                <Text style={[styles.detailVal, { marginBottom: 0 }]}>{job.date}</Text>
              </View>
              <Text style={styles.detailLabel}>Date</Text>
            </View>
            <View style={styles.detailItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Ionicons name="time" size={14} color={COLORS.white} />
                <Text style={[styles.detailVal, { marginBottom: 0 }]}>{job.time}</Text>
              </View>
              <Text style={styles.detailLabel}>Time</Text>
            </View>
            <View style={styles.detailItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Ionicons name="people" size={14} color={COLORS.white} />
                <Text style={[styles.detailVal, { marginBottom: 0 }]}>{job.spots}</Text>
              </View>
              <Text style={styles.detailLabel}>Spots Left</Text>
            </View>
            <View style={styles.detailItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Ionicons name="construct" size={14} color={COLORS.white} />
                <Text style={[styles.detailVal, { marginBottom: 0 }]}>{job.type}</Text>
              </View>
              <Text style={styles.detailLabel}>Work Type</Text>
            </View>
          </View>

          {/* Includes */}
          <View style={styles.includesRow}>
            <View style={[styles.includeChip, job.food && styles.includeActive]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="restaurant" size={14} color={COLORS.white} />
                <Text style={styles.includeText}>
                  Food {job.food ? 'Included' : 'Not Included'}
                </Text>
              </View>
            </View>
            <View style={[styles.includeChip, job.stay && styles.includeActive]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="home" size={14} color={COLORS.white} />
                <Text style={styles.includeText}>
                  Stay {job.stay ? 'Included' : 'Not Included'}
                </Text>
              </View>
            </View>
          </View>

          {/* Description */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>About This Job</Text>
            <Text style={styles.cardText}>{job.description}</Text>
          </View>

          {/* Employer */}
          <View style={styles.employerCard}>
            <View style={styles.employerAvatar}>
              <Text style={styles.employerAvatarText}>
                {job.employer?.charAt(0)}
              </Text>
            </View>
            <View style={styles.employerInfo}>
              <Text style={styles.employerName}>{job.employer}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="star" size={12} color="#F1C40F" />
                <Text style={styles.employerMeta}>
                  {job.employerRating} • {job.employerJobs} jobs posted
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={() => navigation.navigate('WorkerChat')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="chatbubble" size={14} color={COLORS.white} />
                <Text style={styles.chatBtnText}>Chat</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Negotiate */}
          <TouchableOpacity
            style={styles.negotiateToggle}
            onPress={() => setNegotiate(!negotiate)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="chatbubble" size={16} color={COLORS.primary} />
              <Text style={styles.negotiateToggleText}>
                Negotiate Salary
              </Text>
              <Ionicons name={negotiate ? "chevron-up" : "chevron-down"} size={16} color={COLORS.primary} />
            </View>
          </TouchableOpacity>

          {negotiate && (
            <View style={styles.negotiateBox}>
              <TextInput
                style={styles.negotiateInput}
                placeholder="Your expected salary (₹)"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="numeric"
                value={offer}
                onChangeText={setOffer}
              />
              <TouchableOpacity style={styles.sendOfferBtn}>
                <Text style={styles.sendOfferText}>Send Offer</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Apply Buttons */}
          <View style={styles.applyRow}>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => navigation.navigate('Booking', { job, role: 'worker' })}
              activeOpacity={0.85}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
                <Text style={styles.applyBtnText}>Apply Now</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.skipBtnText}>Skip</Text>
            </TouchableOpacity>
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  hero: {
    backgroundColor: COLORS.card,
    padding: 24,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 20,
    color: COLORS.white,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 6,
  },
  heroLocation: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  heroPayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  heroPay: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  heroPayUnit: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  body: {
    padding: 16,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  detailItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  includesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  includeChip: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  includeActive: {
    borderColor: '#5DCAA5',
    backgroundColor: '#0A2018',
  },
  includeText: {
    fontSize: 12,
    color: COLORS.white,
    fontWeight: '500',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 8,
  },
  cardText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  employerCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  employerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  employerAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  employerInfo: { flex: 1 },
  employerName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 3,
  },
  employerMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  chatBtn: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chatBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '500',
  },
  negotiateToggle: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  negotiateToggleText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  negotiateBox: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  negotiateInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    color: COLORS.white,
    fontSize: 14,
  },
  sendOfferBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  sendOfferText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 14,
  },
  applyRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  applyBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  skipBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  skipBtnText: {
    color: COLORS.textSecondary,
    fontSize: 15,
  },
});