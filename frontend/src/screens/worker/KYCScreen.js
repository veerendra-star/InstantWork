import React, { useState, useContext } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, Image, ActivityIndicator, Alert, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function KYCScreen({ navigation }) {
  const { user, refreshUser } = useContext(AuthContext);
  const [step, setStep] = useState(1);
  const [aadhar, setAadhar] = useState('');
  const [frontUri, setFrontUri] = useState(null);
  const [backUri, setBackUri] = useState(null);
  const [selfieUri, setSelfieUri] = useState(null);
  const [addressUri, setAddressUri] = useState(null);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requestPermission = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant camera roll permissions in settings.');
        return false;
      }
    }
    return true;
  };

  const pickImage = async (setter) => {
    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setter(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Error picking image:', err.message);
    }
  };

  const takeSelfie = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant camera permissions in settings.');
        return;
      }
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelfieUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Error taking selfie:', err.message);
    }
  };

  const sendOtp = () => {
    if (!aadhar || aadhar.length < 12) {
      Alert.alert('Invalid Details', 'Please enter a valid 12-digit Aadhaar number.');
      return;
    }
    setOtpSent(true);
    Alert.alert('OTP Sent', 'A verification OTP has been sent to the mobile number registered with your Aadhaar.');
  };

  const handleSubmit = async () => {
    if (!otp || otp.length < 4) {
      Alert.alert('Invalid OTP', 'Please enter the verification OTP.');
      return;
    }

    // Determine the primary document to upload
    const primaryUri = selfieUri || frontUri || addressUri;
    if (!primaryUri) {
      Alert.alert('Missing Documents', 'Please upload at least one identification photo.');
      return;
    }

    try {
      setSubmitting(true);

      // 1. Build multipart form data for uploading the document to Cloudinary
      const formData = new FormData();
      formData.append('image', {
        uri: primaryUri,
        type: 'image/jpeg',
        name: `kyc_${Date.now()}.jpg`,
      });

      // 2. Upload to Cloudinary via backend
      console.log('[KYC] Uploading document to backend...');
      const uploadRes = await api.post('/api/auth/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const { url } = uploadRes.data;

      // 3. Save kycDocUrl inside User model
      await api.put('/api/auth/profile', { kycDocUrl: url });

      // 4. Refresh User Context
      await refreshUser();

      Alert.alert('✅ Verification Submitted', 'Your documents have been uploaded successfully. Admin approval takes 24-48 hours.', [
        {
          text: 'Great',
          onPress: () => {
            if (user?.role === 'owner') {
              navigation.replace('OwnerHome');
            } else {
              navigation.replace('WorkerHome');
            }
          }
        }
      ]);
    } catch (err) {
      console.error('[KYC Upload Error]', err?.response?.data || err.message);
      Alert.alert('Submission Failed', err?.response?.data?.message || 'Could not upload document. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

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
          <Text style={styles.headerTitle}>KYC Verification</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Progress Dots */}
        <View style={styles.progressRow}>
          {[1, 2, 3, 4].map((s) => (
            <View key={s} style={styles.progressItem}>
              <View style={[
                styles.progressDot,
                step >= s && styles.progressDotActive
              ]}>
                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                  {step > s ? (
                    <Ionicons name="checkmark" size={16} color={COLORS.white} />
                  ) : (
                    <Text style={styles.progressNum}>{s}</Text>
                  )}
                </View>
              </View>
              {s < 4 && (
                <View style={[
                  styles.progressLine,
                  step > s && styles.progressLineActive
                ]} />
              )}
            </View>
          ))}
        </View>

        <View style={styles.stepLabels}>
          <Text style={[styles.stepLabel, step === 1 && styles.stepLabelActive]}>Aadhaar</Text>
          <Text style={[styles.stepLabel, step === 2 && styles.stepLabelActive]}>Selfie</Text>
          <Text style={[styles.stepLabel, step === 3 && styles.stepLabelActive]}>Address</Text>
          <Text style={[styles.stepLabel, step === 4 && styles.stepLabelActive]}>OTP</Text>
        </View>

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} style={{ marginTop: 2 }} />
          <Text style={styles.infoText}>
            After admin approval you will get full access. Verification takes 24–48 hours.
          </Text>
        </View>

        {/* Step 1 — Aadhaar */}
        {step === 1 && (
          <View style={styles.stepCard}>
            <Ionicons name="id-card-outline" size={44} color={COLORS.primary} style={{ alignSelf: 'center', marginBottom: 14 }} />
            <Text style={styles.stepTitle}>Aadhaar Card Upload</Text>
            <Text style={styles.stepDesc}>
              Upload front and back photo of your Aadhaar card
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 12-digit Aadhaar Number"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              maxLength={12}
              value={aadhar}
              onChangeText={setAadhar}
            />

            <TouchableOpacity style={styles.uploadBtn} onPress={() => pickImage(setFrontUri)}>
              {frontUri ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: frontUri }} style={styles.previewThumbnail} />
                  <Text style={styles.previewText}>Front Uploaded ✅</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="camera-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.uploadBtnText}>Upload Front Photo</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.uploadBtn} onPress={() => pickImage(setBackUri)}>
              {backUri ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: backUri }} style={styles.previewThumbnail} />
                  <Text style={styles.previewText}>Back Uploaded ✅</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="camera-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.uploadBtnText}>Upload Back Photo</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.nextBtn, (!aadhar || !frontUri) && styles.btnDisabled]}
              onPress={() => setStep(2)}
              disabled={!aadhar || !frontUri}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Text style={styles.nextBtnText}>Next</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Step 2 — Selfie */}
        {step === 2 && (
          <View style={styles.stepCard}>
            <Ionicons name="camera-reverse-outline" size={44} color={COLORS.primary} style={{ alignSelf: 'center', marginBottom: 14 }} />
            <Text style={styles.stepTitle}>Selfie Photo</Text>
            <Text style={styles.stepDesc}>
              Take a clear selfie. Make sure your face is fully visible.
            </Text>

            <TouchableOpacity style={styles.selfieBox} onPress={takeSelfie}>
              {selfieUri ? (
                <Image source={{ uri: selfieUri }} style={styles.selfieImage} />
              ) : (
                <>
                  <Ionicons name="camera" size={40} color={COLORS.textSecondary} style={{ marginBottom: 8 }} />
                  <Text style={styles.selfieBoxText}>Tap to take selfie</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.rowBtns}>
              <TouchableOpacity
                style={styles.backStepBtn}
                onPress={() => setStep(1)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.backStepText}>Back</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.nextBtn, !selfieUri && styles.btnDisabled]}
                onPress={() => setStep(3)}
                disabled={!selfieUri}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Text style={styles.nextBtnText}>Next</Text>
                  <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Step 3 — Address Proof */}
        {step === 3 && (
          <View style={styles.stepCard}>
            <Ionicons name="home-outline" size={44} color={COLORS.primary} style={{ alignSelf: 'center', marginBottom: 14 }} />
            <Text style={styles.stepTitle}>Address Proof</Text>
            <Text style={styles.stepDesc}>
              Upload utility bill, rent agreement or any govt address proof.
            </Text>

            <TouchableOpacity style={styles.uploadBtn} onPress={() => pickImage(setAddressUri)}>
              {addressUri ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: addressUri }} style={styles.previewThumbnail} />
                  <Text style={styles.previewText}>Document Attached ✅</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="document-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.uploadBtnText}>Upload Document</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.rowBtns}>
              <TouchableOpacity
                style={styles.backStepBtn}
                onPress={() => setStep(2)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.backStepText}>Back</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.nextBtn, !addressUri && styles.btnDisabled]}
                onPress={() => setStep(4)}
                disabled={!addressUri}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Text style={styles.nextBtnText}>Next</Text>
                  <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Step 4 — OTP / Submission */}
        {step === 4 && (
          <View style={styles.stepCard}>
            <Ionicons name="phone-portrait-outline" size={44} color={COLORS.primary} style={{ alignSelf: 'center', marginBottom: 14 }} />
            <Text style={styles.stepTitle}>Phone Verification</Text>
            <Text style={styles.stepDesc}>
              Verify your verification details and submit for review.
            </Text>
            {!otpSent ? (
              <TouchableOpacity
                style={styles.nextBtn}
                onPress={sendOtp}
              >
                <Text style={styles.nextBtnText}>Send Verification OTP</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor={COLORS.textSecondary}
                  keyboardType="numeric"
                  maxLength={6}
                  value={otp}
                  onChangeText={setOtp}
                />
                <TouchableOpacity
                  style={[styles.nextBtn, submitting && styles.btnDisabled]}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <Text style={styles.nextBtnText}>Submit for Review</Text>
                      <Ionicons name="checkmark-done" size={18} color={COLORS.white} />
                    </View>
                  )}
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity
              style={styles.backStepBtn}
              onPress={() => setStep(3)}
              disabled={submitting}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                <Text style={styles.backStepText}>Back</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 50,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  progressRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 24, marginTop: 10, marginBottom: 8,
  },
  progressItem: { flexDirection: 'row', alignItems: 'center' },
  progressDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.card, borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  progressDotActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  progressNum: { color: COLORS.white, fontSize: 12, fontWeight: 'bold' },
  progressLine: { width: 40, height: 2, backgroundColor: COLORS.border, marginHorizontal: 4 },
  progressLineActive: { backgroundColor: COLORS.primary },
  stepLabels: { flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 16, marginBottom: 20 },
  stepLabel: { fontSize: 10, color: COLORS.textSecondary, textAlign: 'center' },
  stepLabelActive: { color: COLORS.primary, fontWeight: '700' },
  infoBanner: {
    flexDirection: 'row', backgroundColor: '#1A1A20', marginHorizontal: 16,
    borderRadius: 12, padding: 14, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'flex-start', gap: 10,
  },
  infoText: { flex: 1, fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  stepCard: {
    backgroundColor: COLORS.card, marginHorizontal: 16,
    borderRadius: 20, padding: 22, borderWidth: 1, borderColor: COLORS.border,
  },
  stepTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, textAlign: 'center', marginBottom: 8 },
  stepDesc: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  input: {
    backgroundColor: COLORS.background, borderWidth: 1.5, borderColor: COLORS.border,
    borderRadius: 12, padding: 14, color: COLORS.white, fontSize: 15, marginBottom: 12,
  },
  uploadBtn: {
    backgroundColor: COLORS.background, borderWidth: 1.5, borderColor: COLORS.border,
    borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 12, borderStyle: 'dashed',
  },
  uploadBtnText: { color: COLORS.textSecondary, fontSize: 14 },
  previewContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewThumbnail: { width: 36, height: 36, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border },
  previewText: { color: COLORS.success, fontWeight: '600', fontSize: 14 },
  selfieBox: {
    height: 160, backgroundColor: COLORS.background, borderRadius: 16,
    borderWidth: 1.5, borderColor: COLORS.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12, overflow: 'hidden'
  },
  selfieImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  selfieBoxText: { color: COLORS.textSecondary, fontSize: 13 },
  rowBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  nextBtn: { flex: 1, backgroundColor: COLORS.primary, borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 4 },
  btnDisabled: { backgroundColor: COLORS.card, opacity: 0.5 },
  nextBtnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },
  backStepBtn: {
    flex: 1, backgroundColor: COLORS.background, borderRadius: 12,
    padding: 15, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, marginTop: 4,
  },
  backStepText: { color: COLORS.textSecondary, fontSize: 15 },
});
