import React from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export default function RoleScreen({ navigation }) {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Who are you?</Text>
      <Text style={styles.subtitle}>Select your role to continue</Text>

      {/* Owner Card */}
      <TouchableOpacity
        style={[styles.card, styles.ownerCard]}
        onPress={() => navigation.navigate('OwnerHome')}
        activeOpacity={0.85}
      >
        <Ionicons name="business" size={38} color={COLORS.primary} style={{ marginRight: 16 }} />
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>Owner / Employer</Text>
          <Text style={styles.cardDesc}>
            Post jobs, hire workers, manage events
          </Text>
          <View style={styles.cardTags}>
            <Text style={styles.tag}>Post Jobs</Text>
            <Text style={styles.tag}>Hire Workers</Text>
            <Text style={styles.tag}>Payments</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={22} color={COLORS.primary} style={{ marginLeft: 8 }} />
      </TouchableOpacity>

      {/* Worker Card */}
      <TouchableOpacity
        style={[styles.card, styles.workerCard]}
        onPress={() => navigation.navigate('WorkerHome')}
        activeOpacity={0.85}
      >
        <Ionicons name="construct" size={38} color="#5DCAA5" style={{ marginRight: 16 }} />
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>Worker</Text>
          <Text style={styles.cardDesc}>
            Find jobs, earn money, work nearby
          </Text>
          <View style={styles.cardTags}>
            <Text style={[styles.tag, styles.tagGreen]}>Find Jobs</Text>
            <Text style={[styles.tag, styles.tagGreen]}>Earn Money</Text>
            <Text style={[styles.tag, styles.tagGreen]}>KYC Verified</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#5DCAA5" style={{ marginLeft: 8 }} />
      </TouchableOpacity>

      <Text style={styles.note}>
        One account = one role only.{'\n'}
        Create separate account to switch roles.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
  },
  card: {
    borderRadius: 22,
    padding: 22,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    backgroundColor: COLORS.card,
  },
  ownerCard: {
    borderColor: COLORS.primary,
  },
  workerCard: {
    borderColor: '#5DCAA5',
  },
  cardIcon: {
    fontSize: 38,
    marginRight: 16,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 10,
    lineHeight: 18,
  },
  cardTags: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  tag: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagGreen: {
    color: '#5DCAA5',
    borderColor: '#5DCAA5',
  },
  arrow: {
    fontSize: 22,
    marginLeft: 8,
  },
  note: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 24,
    lineHeight: 20,
    opacity: 0.6,
  },
});
