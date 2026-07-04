import React from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export default function JobDetailScreen({ navigation, route }) {
  const { job } = route.params;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
          <Text style={styles.backText}>Back</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.detailCard}>
        <Text style={styles.detailTitle}>{job.title}</Text>
        <Text style={styles.detailPay}>{job.pay}/day</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Ionicons name="location" size={14} color={COLORS.textSecondary} />
          <Text style={styles.detailMeta}>{job.location}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Ionicons name="time" size={14} color={COLORS.textSecondary} />
          <Text style={styles.detailMeta}>{job.time}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Ionicons name="pricetag" size={14} color={COLORS.textSecondary} />
          <Text style={styles.detailMeta}>{job.category}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Ionicons name="people" size={14} color={COLORS.textSecondary} />
          <Text style={styles.detailMeta}>
            {Math.max(0, (job.workers || 1) - (job.applicants ? job.applicants.length : 0))} workers needed
          </Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.detailLabel}>Job Description</Text>
        <Text style={styles.detailDesc}>
          We are looking for experienced workers for {job.title} at {job.location}.
          Good pay, flexible timings. Immediate joining available.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Booking', { job, role: 'worker' })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
          <Text style={styles.buttonText}>Apply Now</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 24, paddingTop: 50 },
  backBtn: { marginBottom: 20 },
  backText: { color: COLORS.primary, fontSize: 16 },
  detailCard: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 20, marginBottom: 20,
  },
  detailTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.white, marginBottom: 8 },
  detailPay: { fontSize: 28, fontWeight: 'bold', color: COLORS.primary, marginBottom: 12 },
  detailMeta: { fontSize: 14, color: COLORS.textSecondary },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 16 },
  detailLabel: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 8 },
  detailDesc: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  button: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    padding: 16, alignItems: 'center',
  },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});