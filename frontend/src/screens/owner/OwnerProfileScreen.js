import React, { useState, useContext, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, ActivityIndicator, Alert, Platform, Modal, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

export default function OwnerProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Owner Edit states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editBusinessName, setEditBusinessName] = useState(user?.businessName || '');
  const [editBusinessType, setEditBusinessType] = useState(user?.businessType || '');
  const [editLocation, setEditLocation] = useState(user?.location || '');
  const [editGst, setEditGst] = useState(user?.gst || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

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
      
      await api.put('/api/auth/profile', {
        businessName: editBusinessName,
        businessType: editBusinessType,
        location: editLocation,
        gst: editGst
      });

      await refreshUser();
      setEditModalVisible(false);
      Alert.alert('✅ Success', 'Business profile updated!');
    } catch (err) {
      console.error('[Profile Update Error]', err?.response?.data || err.message);
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update business profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const displayName = user?.name || 'Owner';
  const displayBusiness = user?.businessName || 'My Business';
  const displayType = user?.businessType || '';
  const displayLocation = user?.location || 'Location not set';
  const displayRating = user?.rating || 0;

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
              setEditBusinessName(user?.businessName || '');
              setEditBusinessType(user?.businessType || '');
              setEditLocation(user?.location || '');
              setEditGst(user?.gst || '');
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

          <Text style={styles.profileName}>{displayBusiness}</Text>
          <Text style={styles.profileRole}>{displayType ? `${displayType} · Owner` : 'Owner / Employer'}</Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <Ionicons name="location" size={12} color={COLORS.textSecondary} />
            <Text style={[styles.profileLocation, { marginBottom: 0 }]}>{displayLocation}</Text>
          </View>

          {displayRating > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 }}>
              <Ionicons name="star" size={14} color="#F1C40F" />
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{displayRating.toFixed(1)}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>rating</Text>
            </View>
          )}

          <View style={styles.verifyBadge}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="checkmark-circle" size={14} color="#5DCAA5" />
              <Text style={styles.verifyText}>KYC Verified</Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>—</Text>
            <Text style={styles.statLabel}>Jobs Posted</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{displayRating > 0 ? displayRating.toFixed(1) : '—'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>Active</Text>
            <Text style={styles.statLabel}>Status</Text>
          </View>
        </View>

        {/* Menu */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuCard}>

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('PostJob')}
            >
              <Ionicons name="add-circle-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>Post New Job</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('ManageJobs')}
            >
              <Ionicons name="clipboard-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>Manage Jobs</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('OwnerChat')}
            >
              <Ionicons name="chatbubble-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>Messages</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('OwnerPaymentHistory')}
            >
              <Ionicons name="cash-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>Payment History</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>Notifications</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('KYC')}
            >
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={styles.menuLabel}>KYC Documents</Text>
              <View style={styles.verifiedSmall}>
                <Text style={styles.verifiedSmallText}>Verified</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => {
            await logout();
            navigation.replace('Login');
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.textSecondary} />
            <Text style={styles.logoutText}>Logout</Text>
          </View>
        </TouchableOpacity>

        {/* Edit Modal */}
        <Modal
          visible={editModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Business Details</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                  <Ionicons name="close" size={24} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.modalBody}>
                <Text style={styles.inputLabel}>Business Name</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Ravi Caterers"
                  placeholderTextColor={COLORS.textSecondary}
                  value={editBusinessName}
                  onChangeText={setEditBusinessName}
                />

                <Text style={styles.inputLabel}>Business Type</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Catering, Food Service"
                  placeholderTextColor={COLORS.textSecondary}
                  value={editBusinessType}
                  onChangeText={setEditBusinessType}
                />

                <Text style={styles.inputLabel}>Location</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Hubballi, Karnataka"
                  placeholderTextColor={COLORS.textSecondary}
                  value={editLocation}
                  onChangeText={setEditLocation}
                />

                <Text style={styles.inputLabel}>GST Number (Optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. 29AAAAA0000A1Z5"
                  placeholderTextColor={COLORS.textSecondary}
                  value={editGst}
                  onChangeText={setEditGst}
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
              </ScrollView>
            </View>
          </View>
        </Modal>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  avatarImage: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: COLORS.primary },
  avatarCircle: {
    width: 88, height: 88, borderRadius: 22, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: COLORS.primaryDark,
  },
  avatarText: { fontSize: 28, fontWeight: 'bold', color: COLORS.white },
  cameraOverlay: {
    position: 'absolute', bottom: 2, right: 2, width: 26, height: 26, borderRadius: 13,
    backgroundColor: COLORS.primaryDark, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.card,
  },
  uploadingText: { fontSize: 12, color: COLORS.primary, marginBottom: 8, marginTop: -4 },
  profileName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white, marginBottom: 4 },
  profileRole: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 6 },
  profileLocation: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14 },
  verifyBadge: { backgroundColor: '#0A2018', borderWidth: 1, borderColor: '#5DCAA5', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  verifyText: { color: '#5DCAA5', fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  statVal: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 11, color: COLORS.textSecondary },
  section: { marginHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white, marginBottom: 12 },
  menuCard: { backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.white },
  menuDivider: { height: 1, backgroundColor: COLORS.border, marginLeft: 52 },
  verifiedSmall: { backgroundColor: '#0A2018', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: '#5DCAA5', marginRight: 4 },
  verifiedSmallText: { color: '#5DCAA5', fontSize: 11, fontWeight: '600' },
  logoutBtn: { margin: 16, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  logoutText: { color: COLORS.textSecondary, fontSize: 15 },
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderWidth: 1, borderColor: COLORS.border, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  modalBody: { gap: 14, paddingBottom: 20 },
  inputLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  modalInput: { backgroundColor: COLORS.background, borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, padding: 14, color: COLORS.white, fontSize: 15, marginBottom: 10 },
  saveBtn: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
});
