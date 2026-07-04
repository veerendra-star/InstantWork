import React, { useState, useContext, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, ActivityIndicator, Alert, Platform, Modal, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

export default function WorkerProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const [available, setAvailable] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Profile Edit modal states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editLocation, setEditLocation] = useState(user?.location || '');
  const [editSkills, setEditSkills] = useState(user?.skills?.join(', ') || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Reviews states
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const fetchReviews = async () => {
    if (!user?.id) return;
    try {
      setLoadingReviews(true);
      const res = await api.get(`/api/reviews/user/${user.id}`);
      setReviews(res.data);
    } catch (err) {
      console.warn('Could not fetch reviews:', err.message);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [user?.id]);

  const handlePickAvatar = useCallback(async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Camera roll permission is needed to pick a photo.',
            [{ text: 'OK' }]
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const asset = result.assets[0];
      setUploadingAvatar(true);

      const formData = new FormData();
      formData.append('image', {
        uri: asset.uri,
        type: asset.mimeType || 'image/jpeg',
        name: `avatar_${Date.now()}.jpg`,
      });

      const uploadRes = await api.post('/api/auth/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const { url } = uploadRes.data;
      await api.put('/api/auth/profile', { avatarUrl: url });
      await refreshUser();

      Alert.alert('✅ Success', 'Profile photo updated!');
    } catch (err) {
      console.error('[Avatar Upload Error]', err?.response?.data || err.message);
      Alert.alert('Upload Failed', err?.response?.data?.message || 'Could not upload photo. Try again.');
    } finally {
      setUploadingAvatar(false);
    }
  }, [refreshUser]);

  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      
      const skillsArray = editSkills
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      await api.put('/api/auth/profile', {
        location: editLocation,
        skills: skillsArray
      });

      await refreshUser();
      setEditModalVisible(false);
      Alert.alert('✅ Success', 'Profile details updated!');
    } catch (err) {
      console.error('[Profile Update Error]', err?.response?.data || err.message);
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save profile. Try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const displayName = user?.name || 'Worker';
  const displayLocation = user?.location || 'Location not set';
  const displayRating = user?.rating || 0;
  const displayJobsDone = user?.jobsDone || 0;
  const displaySkills = user?.skills || [];
  const displayKyc = !!user?.kycDocUrl;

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
          <Text style={styles.headerTitle}>My Profile</Text>
          <TouchableOpacity 
            style={styles.editBtn}
            onPress={() => {
              setEditLocation(user?.location || '');
              setEditSkills(user?.skills?.join(', ') || '');
              setEditModalVisible(true);
            }}
          >
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={handlePickAvatar}
            activeOpacity={0.8}
            disabled={uploadingAvatar}
          >
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
              </View>
            )}
            <View style={styles.cameraOverlay}>
              {uploadingAvatar ? (
                <ActivityIndicator size={12} color={COLORS.white} />
              ) : (
                <Ionicons name="camera" size={13} color={COLORS.white} />
              )}
            </View>
          </TouchableOpacity>

          {uploadingAvatar && (
            <Text style={styles.uploadingText}>Uploading photo…</Text>
          )}

          <Text style={styles.profileName}>{displayName}</Text>
          <Text style={styles.profileRole}>Service Worker</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 }}>
            <Ionicons name="location-outline" size={13} color={COLORS.textSecondary} />
            <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{displayLocation}</Text>
          </View>

          {/* Availability Toggle */}
          <TouchableOpacity
            style={[styles.availBadge, available ? styles.availOn : styles.availOff]}
            onPress={() => setAvailable(!available)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="ellipse" size={10} color={available ? '#5DCAA5' : '#E5484D'} />
              <Text style={styles.availText}>
                {available ? 'Available for Work' : 'Not Available'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Verify Badge */}
          <View style={[styles.verifyBadge, !displayKyc && styles.verifyBadgePending]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons 
                name={displayKyc ? "checkmark-circle" : "time-outline"} 
                size={14} 
                color={displayKyc ? "#5DCAA5" : "#F5A623"} 
              />
              <Text style={[styles.verifyText, !displayKyc && styles.verifyTextPending]}>
                {displayKyc ? 'KYC Verified' : 'KYC Pending Upload'}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{displayJobsDone}</Text>
            <Text style={styles.statLabel}>Jobs Done</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{displayRating > 0 ? displayRating.toFixed(1) : '—'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{reviews.length}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
        </View>

        {/* Skills */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Skills</Text>
          <View style={styles.skillsRow}>
            {displaySkills.length > 0 ? (
              displaySkills.map((skill) => (
                <View key={skill} style={styles.skillChip}>
                  <Text style={styles.skillText}>{skill}</Text>
                </View>
              ))
            ) : (
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>No skills added. Click Edit to add skills.</Text>
            )}
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuCard}>

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('KYC')}
            >
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.white} />
              <Text style={styles.menuLabel}>KYC Documents</Text>
              <View style={[styles.menuBadge, !displayKyc && styles.menuBadgePending]}>
                <Text style={[styles.menuBadgeText, !displayKyc && styles.menuBadgeTextPending]}>
                  {displayKyc ? 'Verified' : 'Pending'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('WorkerEarnings')}
            >
              <Ionicons name="cash-outline" size={20} color={COLORS.white} />
              <Text style={styles.menuLabel}>Earnings & Payments</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('WorkerChat')}
            >
              <Ionicons name="chatbubble-outline" size={20} color={COLORS.white} />
              <Text style={styles.menuLabel}>Messages</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.white} />
              <Text style={styles.menuLabel}>Notifications</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('SOS')}
            >
              <Ionicons name="alert-circle-outline" size={20} color={COLORS.white} />
              <Text style={styles.menuLabel}>Emergency SOS</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

          </View>
        </View>

        {/* Dynamic Reviews Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
          {loadingReviews ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
          ) : reviews.length === 0 ? (
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, paddingLeft: 4 }}>No reviews received yet.</Text>
          ) : (
            reviews.map((rev) => (
              <View key={rev._id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewName}>{rev.reviewer?.name || 'Employer'}</Text>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {[...Array(rev.rating)].map((_, i) => (
                      <Ionicons key={i} name="star" size={12} color="#F1C40F" />
                    ))}
                  </View>
                </View>
                <Text style={styles.reviewText}>{rev.reviewText || 'No comment left.'}</Text>
              </View>
            ))
          )}
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => {
            await logout();
            navigation.replace('Login');
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="log-out-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.logoutText}>Logout</Text>
          </View>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile Details</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Current Location</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Hubballi, Karnataka"
                placeholderTextColor={COLORS.textSecondary}
                value={editLocation}
                onChangeText={setEditLocation}
              />

              <Text style={styles.inputLabel}>Skills (comma separated)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Catering, Delivery, Labour"
                placeholderTextColor={COLORS.textSecondary}
                value={editSkills}
                onChangeText={setEditSkills}
              />

              <TouchableOpacity 
                style={styles.saveBtn} 
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.saveBtnText}>Save Profile Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 20 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  editBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.primary },
  editBtnText: { color: COLORS.primary, fontSize: 13, fontWeight: '600' },
  profileCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16, borderRadius: 20,
    padding: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, marginBottom: 16,
  },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatarImage: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: COLORS.primary },
  avatarCircle: {
    width: 76, height: 76, borderRadius: 22, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: COLORS.primaryDark,
  },
  avatarText: { fontSize: 26, fontWeight: 'bold', color: COLORS.white },
  cameraOverlay: {
    position: 'absolute', bottom: 2, right: 2, width: 24, height: 24, borderRadius: 12,
    backgroundColor: COLORS.primaryDark, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.card,
  },
  uploadingText: { fontSize: 12, color: COLORS.primary, marginBottom: 8, marginTop: -4 },
  profileName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginBottom: 4 },
  profileRole: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 6 },
  availBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 10 },
  availOn: { backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5' },
  availOff: { backgroundColor: '#2A0A0A', borderWidth: 1, borderColor: '#E5484D' },
  availText: { fontSize: 13, fontWeight: '600', color: COLORS.white },
  verifyBadge: { backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  verifyBadgePending: { backgroundColor: '#2A1A00', borderColor: '#F5A623' },
  verifyText: { color: '#5DCAA5', fontSize: 12, fontWeight: '600' },
  verifyTextPending: { color: '#F5A623' },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  statVal: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 11, color: COLORS.textSecondary },
  section: { marginHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 12 },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  skillText: { color: COLORS.primary, fontSize: 13, fontWeight: '500' },
  menuCard: { backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.white },
  menuBadge: { backgroundColor: '#0A2018', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: '#5DCAA5' },
  menuBadgePending: { backgroundColor: '#2A1A00', borderColor: '#F5A623' },
  menuBadgeText: { color: '#5DCAA5', fontSize: 11, fontWeight: '600' },
  menuBadgeTextPending: { color: '#F5A623' },
  menuDivider: { height: 1, backgroundColor: COLORS.border, marginLeft: 52 },
  logoutBtn: { margin: 16, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  logoutText: { color: COLORS.textSecondary, fontSize: 15 },
  // Modal Edit styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderWidth: 1, borderColor: COLORS.border },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  modalBody: { gap: 14 },
  inputLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  modalInput: { backgroundColor: COLORS.background, borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, padding: 14, color: COLORS.white, fontSize: 15, marginBottom: 10 },
  saveBtn: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
  // Review card
  reviewCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  reviewName: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
  reviewText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
});
