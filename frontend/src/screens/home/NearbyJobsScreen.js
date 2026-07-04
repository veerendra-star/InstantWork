import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet,
  TouchableOpacity, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';

export default function NearbyJobsScreen({ navigation }) {
  const [location, setLocation] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchJobs = async (userCoords) => {
    try {
      setLoading(true);
      const response = await api.get('/api/jobs');
      const mapped = response.data.map((job, idx) => {
        const offsetLat = (parseInt(job._id.substring(18, 24), 16) % 100 - 50) / 1000;
        const offsetLng = (parseInt(job._id.substring(12, 18), 16) % 100 - 50) / 1000;
        return {
          id: job._id,
          title: job.title,
          location: job.location,
          pay: `₹${job.pay}`,
          category: job.category,
          time: 'Today',
          latitude: userCoords ? userCoords.latitude + offsetLat : 17.3850 + (idx * 0.01),
          longitude: userCoords ? userCoords.longitude + offsetLng : 78.4867 + (idx * 0.01),
          rawJob: job,
        };
      });
      setJobs(mapped);
    } catch (error) {
      console.error('Error loading nearby jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Location permission is required!');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    setLocation(loc.coords);
    fetchJobs(loc.coords);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.headerTitle}>Available Jobs</Text>
          <Ionicons name="briefcase-outline" size={20} color={COLORS.white} />
        </View>
        <View />
      </View>

      {/* Toggle View Mode */}
      <View style={styles.toggleRow}>
        <TouchableOpacity 
          style={[styles.toggleBtn, viewMode === 'list' && styles.toggleActive]}
          onPress={() => setViewMode('list')}
        >
          <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>List View</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.toggleBtn, viewMode === 'map' && styles.toggleActive]}
          onPress={() => setViewMode('map')}
        >
          <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>Map View</Text>
        </TouchableOpacity>
      </View>

      {/* List View of Available Jobs */}
      {viewMode === 'list' && (
        loading && jobs.length === 0 ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
            {jobs.length === 0 ? (
              <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: 40 }}>
                No nearby jobs available.
              </Text>
            ) : (
              jobs.map((job) => (
                <TouchableOpacity
                  key={job.id}
                  style={styles.jobCard}
                  onPress={() => navigation.navigate('JobDetail', { job: job.rawJob })}
                >
                  <View style={styles.jobHeader}>
                    <Text style={styles.jobTitle}>{job.title}</Text>
                    <Text style={styles.jobPay}>{job.pay}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                    <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{job.location} • </Text>
                    <Ionicons name="time-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{job.time}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={styles.jobBadge}>
                      <Text style={styles.jobBadgeText}>{job.category}</Text>
                    </View>
                    <View style={styles.spotsBadge}>
                      <Text style={styles.spotsText}>
                        {Math.max(0, (job.rawJob?.workers || 1) - (job.rawJob?.applicants ? job.rawJob.applicants.length : 0))} members needed
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )
      )}

      {/* Map View of Available Jobs */}
      {viewMode === 'map' && (
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: location ? location.latitude : 17.3850,
              longitude: location ? location.longitude : 78.4867,
              latitudeDelta: 0.0922,
              longitudeDelta: 0.0421,
            }}
            showsUserLocation={true}
          >
            {jobs.map((job) => (
              <Marker
                key={job.id}
                coordinate={{
                  latitude: job.latitude,
                  longitude: job.longitude,
                }}
                title={job.title}
                description={`${job.category} • ${job.pay}`}
                onPress={() => setSelectedJob(job.rawJob)}
              />
            ))}
          </MapView>

          {/* Floating Selected Job Card */}
          {selectedJob && (
            <View style={styles.selectedCard}>
              <View style={styles.selectedHeader}>
                <Text style={styles.selectedTitle}>{selectedJob.title}</Text>
                <Text style={styles.selectedPay}>₹{selectedJob.pay}</Text>
              </View>
              <Text style={styles.selectedMeta}>
                {selectedJob.location} • {selectedJob.category}
              </Text>
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => navigation.navigate('JobDetail', { job: selectedJob })}
              >
                <Text style={styles.applyBtnText}>View Details & Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ position: 'absolute', top: 10, right: 10 }}
                onPress={() => setSelectedJob(null)}
              >
                <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backText: { color: COLORS.primary, fontSize: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  toggleRow: {
    flexDirection: 'row', margin: 16,
    backgroundColor: COLORS.card, borderRadius: 10, padding: 4,
  },
  toggleBtn: {
    flex: 1, padding: 10, alignItems: 'center', borderRadius: 8,
  },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { color: COLORS.textSecondary, fontWeight: 'bold' },
  toggleTextActive: { color: COLORS.white },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  callout: { padding: 8, minWidth: 120 },
  calloutTitle: { fontWeight: 'bold', fontSize: 14, marginBottom: 4 },
  calloutPay: { color: 'green', fontWeight: 'bold' },
  calloutTime: { color: '#666', fontSize: 12 },
  selectedCard: {
    position: 'absolute', bottom: 20,
    left: 16, right: 16,
    backgroundColor: COLORS.card, borderRadius: 16,
    padding: 16, elevation: 5,
  },
  selectedHeader: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8,
  },
  selectedTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
  selectedPay: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  selectedMeta: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 12 },
  applyBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    padding: 12, alignItems: 'center',
  },
  applyBtnText: { color: COLORS.white, fontWeight: 'bold' },
  listContainer: { flex: 1, padding: 16 },
  jobCard: {
    backgroundColor: COLORS.card, borderRadius: 12,
    padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.border,
  },
  jobHeader: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6,
  },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
  jobPay: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  jobMeta: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 8 },
  jobBadge: {
    backgroundColor: COLORS.primaryDark, borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start',
  },
  jobBadgeText: { color: COLORS.white, fontSize: 11 },
  spotsBadge: {
    backgroundColor: '#0A2018',
    borderColor: '#5DCAA5',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  spotsText: {
    color: '#5DCAA5',
    fontSize: 10,
    fontWeight: 'bold',
  },
});