import React, { useState, useContext, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, ActivityIndicator, Alert, Platform, Modal, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

export default function ProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('history');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Profile Edit modal states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editLocation, setEditLocation] = useState(user?.location || '');
  const [editSkills, setEditSkills] = useState(user?.skills?.join(', ') || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Reviews states
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const renderStars = (count) => (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[...Array(Math.max(0, Math.round(count || 0)))].map((_, i) => (
        <Ionicons key={i} name="star" size={12} color="#F1C40F" />
      ))}
    </View>
  );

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
    if (activeTab === 'reviews') {
      fetchReviews();
    }
  }, [activeTab, user?.id]);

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

  const displayName = user?.name || 'User';
  const displayPhone = user?.phone || '';
  const displayRating = user?.rating || 0;
  const displayJobsDone = user?.jobsDone || 0;
  const displaySkills = user?.skills || [];
  const displayLocation = user?.location || 'Location not set';

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="person-circle-outline" size={22} color={COLORS.white} />
          <Text style={styles.headerTitle}>My Profile</Text>
        </View>
        <TouchableOpacity 
          style={styles.headerEditBtn}
          onPress={() => {
            setEditLocation(user?.location || '');
            setEditSkills(user?.skills?.join(', ') || '');
            setEditModalVisible(true);
          }}
        >
          <Text style={styles.editText}>Edit</Text>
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
            <View style={styles.avatarContainer}>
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
        <Text style={styles.profilePhone}>{displayPhone}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
          <Ionicons name="location" size={12} color={COLORS.textSecondary} />
          <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{displayLocation}</Text>
        </View>

        <View style={styles.ratingRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 6 }}>
            <Ionicons name="star" size={14} color="#F1C40F" />
            <Text style={[styles.ratingText, { marginRight: 0 }]}>{displayRating.toFixed(1)}</Text>
          </View>
          <Text style={styles.ratingCount}>({displayJobsDone} jobs)</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{displayJobsDone}</Text>
            <Text style={styles.statLabel}>Jobs Done</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{displaySkills.length}</Text>
            <Text style={styles.statLabel}>Skills</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{displayRating > 0 ? displayRating.toFixed(1) : '—'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>

      {/* Skills */}
      {displaySkills.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Skills</Text>
          <View style={styles.skillsRow}>
            {displaySkills.map((skill) => (
              <View key={skill} style={styles.skillBadge}>
                <Text style={styles.skillText}>{skill}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            Work History
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'reviews' && styles.activeTab]}
          onPress={() => setActiveTab('reviews')}
        >
          <Text style={[styles.tabText, activeTab === 'reviews' && styles.activeTabText]}>
            Reviews
          </Text>
        </TouchableOpacity>
      </View>

      {/* Work History */}
      {activeTab === 'history' && (
        <View style={styles.section}>
          <View style={styles.emptyCard}>
            <Ionicons name="briefcase-outline" size={36} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Job history coming soon</Text>
            <Text style={styles.emptySubText}>Your completed jobs will appear here</Text>
          </View>
        </View>
      )}

      {/* Reviews */}
      {activeTab === 'reviews' && (
        <View style={styles.section}>
          {loadingReviews ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 20 }} />
          ) : reviews.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="star-outline" size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No reviews yet</Text>
              <Text style={styles.emptySubText}>Reviews from employers will appear here</Text>
            </View>
          ) : (
            reviews.map((item) => (
              <View key={item._id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewName}>{item.reviewer?.name || 'Anonymous'}</Text>
                  <Text style={styles.reviewRating}>{renderStars(item.rating)}</Text>
                </View>
                <Text style={styles.reviewText}>{item.reviewText || 'No comment left.'}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* Logout */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={async () => {
          await logout();
          navigation.replace('Login');
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </View>
      </TouchableOpacity>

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

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  headerEditBtn: { padding: 4 },
  editText: { color: COLORS.primary, fontSize: 16 },
  profileCard: {
    backgroundColor: COLORS.card, margin: 16,
    borderRadius: 16, padding: 20, alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatarImage: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: COLORS.primary },
  avatarContainer: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: COLORS.primaryDark,
  },
  avatarText: { fontSize: 30, fontWeight: 'bold', color: COLORS.white },
  cameraOverlay: {
    position: 'absolute', bottom: 2, right: 2, width: 26, height: 26, borderRadius: 13,
    backgroundColor: COLORS.primaryDark, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.card,
  },
  uploadingText: { fontSize: 12, color: COLORS.primary, marginBottom: 8, marginTop: -4 },
  profileName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginBottom: 4 },
  profilePhone: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  ratingText: { fontSize: 16, color: COLORS.white, marginRight: 6 },
  ratingCount: { fontSize: 13, color: COLORS.textSecondary },
  statsRow: {
    flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 16,
  },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  statDivider: { width: 1, height: 40, backgroundColor: COLORS.border },
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white, marginBottom: 12 },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  skillBadge: {
    backgroundColor: COLORS.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
    marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: COLORS.primary,
  },
  skillText: { color: COLORS.primary, fontSize: 13 },
  tabRow: {
    flexDirection: 'row', marginHorizontal: 16, marginBottom: 16,
    backgroundColor: COLORS.card, borderRadius: 10, padding: 4,
  },
  tab: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontWeight: 'bold' },
  activeTabText: { color: COLORS.white },
  emptyCard: {
    backgroundColor: COLORS.card, borderRadius: 14, padding: 32,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  emptyText: { fontSize: 15, color: COLORS.white, marginTop: 12, fontWeight: '600' },
  emptySubText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  logoutBtn: { margin: 16, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: COLORS.error, alignItems: 'center' },
  logoutText: { color: COLORS.error, fontWeight: 'bold', fontSize: 16 },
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
  // Review styles
  reviewCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 16, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  reviewName: { fontSize: 15, fontWeight: 'bold', color: COLORS.white },
  reviewRating: { flexDirection: 'row' },
  reviewText: { fontSize: 13, color: COLORS.textSecondary },
});