import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function WorkerHistoryScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [selectedFilter, setSelectedFilter] = useState('Applied');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const previousBookingsRef = useRef([]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/bookings');
      
      // Filter out duplicate bookings by ID (just in case there are duplicates in MongoDB query)
      const unique = [];
      const seen = new Set();
      for (const b of response.data) {
        if (b && b._id && !seen.has(b._id)) {
          seen.add(b._id);
          unique.push(b);
        }
      }
      setBookings(unique);

      previousBookingsRef.current = unique;
      const active = unique.find(b => b.status === 'Accepted');
      setActiveBooking(active || null);
    } catch (error) {
      console.error('Error fetching bookings history:', error);
      Alert.alert('Error', 'Failed to load job history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchBookings();
    });

    const pollInterval = setInterval(() => {
      api.get('/api/bookings')
        .then(res => {
          const currentBookings = res.data;
          const active = currentBookings.find(b => b.status === 'Accepted');
          
          if (active) {
            const oldBooking = previousBookingsRef.current.find(b => b._id === active._id);
            if (oldBooking && oldBooking.status === 'Pending') {
              navigation.navigate('AcceptedWorker', {
                workerName: active.worker?.name || user?.name || 'Worker',
                workerSkill: active.worker?.skills?.join(', ') || user?.skills?.join(', ') || 'General',
                workerRating: active.worker?.rating?.toString() || user?.rating?.toString() || '0.0',
                jobTitle: active.job?.title || 'Job',
                bookingId: active._id,
              });
            }
          }
          previousBookingsRef.current = currentBookings;

          setActiveBooking(prev => {
            if (JSON.stringify(prev) !== JSON.stringify(active)) {
              return active || null;
            }
            return prev;
          });
          
          const unique = [];
          const seen = new Set();
          for (const b of currentBookings) {
            if (b && b._id && !seen.has(b._id)) {
              seen.add(b._id);
              unique.push(b);
            }
          }
          setBookings(unique);
        })
        .catch(err => console.warn('Silent bookings poll failed:', err.message));
    }, 6000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [navigation, user]);

  const handleDeleteBooking = (bookingId, jobTitle) => {
    Alert.alert(
      'Delete History',
      `Are you sure you want to remove "${jobTitle}" from your history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.delete(`/api/bookings/${bookingId}`);
              Alert.alert('Success', 'History record deleted.');
              fetchBookings();
            } catch (err) {
              console.error('Error deleting booking:', err);
              Alert.alert('Error', 'Failed to delete record.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const mappedBookings = bookings
    .filter(b => b && b.job && b.owner) // Exclude orphaned mock bookings
    .map(b => {
      let mappedStatus = 'Applied';
      if (b.status === 'Completed') mappedStatus = 'Finished';
      else if (b.status === 'Cancelled') mappedStatus = 'Finished';
      else if (b.status === 'Accepted') mappedStatus = 'Accepted';
      else if (b.status === 'Pending') mappedStatus = 'Applied';

      return {
        id: b._id,
        title: b.job.title,
        employer: b.owner.name || b.owner.businessName || 'Employer',
        pay: b.job.pay ? `₹${b.job.pay}` : 'N/A',
        date: b.createdAt ? new Date(b.createdAt).toLocaleDateString() : 'Today',
        time: b.time || '10:00 AM',
        status: mappedStatus,
        rating: b.owner.rating || null,
        rawBooking: b
      };
    });

  const filteredHistory = mappedBookings.filter(job => {
    if (selectedFilter === 'Applied') {
      return job.status === 'Applied' || job.status === 'Accepted';
    } else if (selectedFilter === 'Finished') {
      return job.status === 'Finished';
    }
    return false;
  });

  const getStatusStyle = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return {
          bg: COLORS.successBg || '#0A2018',
          border: COLORS.success || '#2ECC71',
          text: COLORS.success || '#2ECC71',
        };
      case 'ongoing':
        return {
          bg: COLORS.warningBg || '#2A1A00',
          border: COLORS.warning || '#F39C12',
          text: COLORS.warning || '#F39C12',
        };
      case 'applied':
        return {
          bg: '#0A2018',
          border: '#5DCAA5',
          text: '#5DCAA5',
        };
      case 'apply':
        return {
          bg: '#1E1E2A',
          border: '#888888',
          text: '#888888',
        };
      default:
        return {
          bg: 'rgba(229,72,77,0.1)',
          border: '#E5484D',
          text: '#E5484D',
        };
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Applied Jobs</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {['Applied', 'Finished'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterTab,
              selectedFilter === filter && styles.activeFilterTab
            ]}
            onPress={() => setSelectedFilter(filter)}
          >
            <Text style={[
              styles.filterText,
              selectedFilter === filter && styles.activeFilterText
            ]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* History List */}
      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : filteredHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No jobs found in this section.</Text>
          </View>
        ) : (
          filteredHistory.map((item) => {
            const statusTheme = getStatusStyle(item.status);
            return (
              <View key={item.id} style={styles.jobCard}>
                <View style={styles.jobTop}>
                  <Text style={styles.jobTitle}>{item.title}</Text>
                  <Text style={styles.jobPay}>{item.pay}/day</Text>
                </View>

                <View style={styles.jobMeta}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{item.rawBooking.job?.location || 'Unknown'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="construct-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{item.rawBooking.job?.category || 'General'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="people-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.metaChip}>{item.rawBooking.job?.workers || 1} slots</Text>
                  </View>
                </View>

                {item.rawBooking.job?.description ? (
                  <Text style={styles.jobDesc} numberOfLines={2}>
                    {item.rawBooking.job.description}
                  </Text>
                ) : null}

                <View style={styles.jobActions}>
                  {/* View Owner Profile Button */}
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => navigation.navigate('OwnerPublicProfile', { job: item.rawBooking.job })}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="person-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.viewBtnText}>View Profile</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Conditional Action Button */}
                  {item.status === 'Accepted' ? (
                    <TouchableOpacity
                      style={[styles.applyBtn, { backgroundColor: '#5DCAA5', borderColor: '#5DCAA5', borderWidth: 1 }]}
                      onPress={() => navigation.navigate('AcceptedWorker', {
                        workerName: item.rawBooking.worker?.name || user?.name || 'Worker',
                        workerSkill: item.rawBooking.worker?.skills?.join(', ') || user?.skills?.join(', ') || 'General',
                        workerRating: item.rawBooking.worker?.rating?.toString() || user?.rating?.toString() || '0.0',
                        jobTitle: item.title || 'Job',
                        bookingId: item.id,
                      })}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons 
                          name={'chatbubbles-outline'} 
                          size={14} 
                          color={COLORS.background} 
                        />
                        <Text style={[styles.applyBtnText, { color: COLORS.background }]}>
                          Chat & Map
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : item.status === 'Applied' ? (
                    <TouchableOpacity
                      style={[styles.applyBtn, styles.applyBtnDone]}
                      disabled={true}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons 
                          name={'checkmark-circle'} 
                          size={14} 
                          color={COLORS.white} 
                        />
                        <Text style={styles.applyBtnText}>
                          Applied
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.applyBtn, styles.applyBtnDone, { backgroundColor: '#0A2018', borderColor: '#2ECC71' }]}
                      disabled={true}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons 
                          name={'checkmark-done-circle'} 
                          size={14} 
                          color={'#2ECC71'} 
                        />
                        <Text style={[styles.applyBtnText, { color: '#2ECC71' }]}>
                          Completed
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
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
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    padding: 20,
    paddingTop: 52,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.card,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: COLORS.background,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  activeFilterTab: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
  activeFilterText: {
    color: COLORS.white,
  },
  listContent: {
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  jobCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, flex: 1 },
  jobPay: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary },
  jobMeta: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  metaChip: {
    fontSize: 11, color: COLORS.textSecondary,
    backgroundColor: COLORS.background, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  jobDesc: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 12, lineHeight: 18 },
  jobActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  viewBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: COLORS.background, borderWidth: 1,
    borderColor: COLORS.primary, alignItems: 'center',
  },
  viewBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  applyBtn: { flex: 1.5, backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  applyBtnDone: { backgroundColor: '#1A3022', borderWidth: 1, borderColor: '#5DCAA5' },
  applyBtnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
  activeJobBanner: {
    backgroundColor: '#0A2018',
    borderColor: '#5DCAA5',
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  activeJobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#5DCAA5',
  },
  activeJobTitle: {
    color: '#5DCAA5',
    fontWeight: 'bold',
    fontSize: 13,
  },
  activeJobLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  activeJobName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 4,
  },
  activeJobEmployer: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  activeJobChatBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  activeJobChatBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
