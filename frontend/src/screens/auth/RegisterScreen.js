import React, { useState, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';

const BUSINESS_TYPES = ['Catering', 'Events', 'Security', 'Cleaning', 'Delivery'];
const SKILLS = ['Cooking', 'Serving', 'Cleaning', 'Security', 'Delivery', 'Labour'];

export default function RegisterScreen({ navigation }) {
  const { register } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('worker');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Owner specific
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [gst, setGst] = useState('');

  // Worker specific
  const [selectedSkills, setSelectedSkills] = useState([]);

  const toggleSkill = (skill) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleRegister = async () => {
    if (!name || !phone || !password) {
      Alert.alert('Error', 'Please fill in all required fields!');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match!');
      return;
    }
    setLoading(true);
    const signUpData = {
      name,
      phone,
      password,
      role,
      location,
      businessName: role === 'owner' ? businessName : undefined,
      businessType: role === 'owner' ? businessType : undefined,
      gst: role === 'owner' ? gst : undefined,
      skills: role === 'worker' ? selectedSkills : undefined,
    };
    const result = await register(signUpData);
    setLoading(false);
    
    if (result.success) {
      if (result.user.role === 'owner') {
        navigation.replace('OwnerHome');
      } else {
        navigation.replace('WorkerHome');
      }
    } else {
      Alert.alert('Registration Failed', result.message);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join InstantWork today</Text>
        </View>

        {/* Role Toggle */}
        <View style={styles.roleToggle}>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'worker' && styles.roleBtnActive]}
            onPress={() => setRole('worker')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="construct" size={16} color={role === 'worker' ? COLORS.white : COLORS.textSecondary} />
              <Text style={[styles.roleBtnText, role === 'worker' && styles.roleBtnTextActive]}>Worker</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'owner' && styles.roleBtnActive]}
            onPress={() => setRole('owner')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="business" size={16} color={role === 'owner' ? COLORS.white : COLORS.textSecondary} />
              <Text style={[styles.roleBtnText, role === 'owner' && styles.roleBtnTextActive]}>Owner</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>

          {/* Common Fields */}
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor={COLORS.textSecondary}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Phone Number *</Text>
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="globe-outline" size={16} color={COLORS.white} />
                <Text style={styles.countryCodeText}>+91</Text>
              </View>
            </View>
            <TextInput
              style={styles.phoneInput}
              placeholder="98765 43210"
              placeholderTextColor={COLORS.textSecondary}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <Text style={styles.label}>City / Location *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Hubballi, Karnataka"
            placeholderTextColor={COLORS.textSecondary}
            value={location}
            onChangeText={setLocation}
          />

          {/* Owner Fields */}
          {role === 'owner' && (
            <>
              <Text style={styles.label}>Business Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Ravi Caterers"
                placeholderTextColor={COLORS.textSecondary}
                value={businessName}
                onChangeText={setBusinessName}
              />

              <Text style={styles.label}>Business Type *</Text>
              <View style={styles.chipsRow}>
                {BUSINESS_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.chip, businessType === type && styles.chipActive]}
                    onPress={() => setBusinessType(type)}
                  >
                    <Text style={[styles.chipText, businessType === type && styles.chipTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>GST Number (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 29ABCDE1234F1Z5"
                placeholderTextColor={COLORS.textSecondary}
                value={gst}
                onChangeText={setGst}
                autoCapitalize="characters"
              />
            </>
          )}

          {/* Worker Fields */}
          {role === 'worker' && (
            <>
              <Text style={styles.label}>Your Skills *</Text>
              <View style={styles.chipsRow}>
                {SKILLS.map((skill) => (
                  <TouchableOpacity
                    key={skill}
                    style={[styles.chip, selectedSkills.includes(skill) && styles.chipActive]}
                    onPress={() => toggleSkill(skill)}
                  >
                    <Text style={[styles.chipText, selectedSkills.includes(skill) && styles.chipTextActive]}>
                      {skill}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Password *</Text>
          <TextInput
            style={styles.input}
            placeholder="Create strong password"
            placeholderTextColor={COLORS.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Text style={styles.label}>Confirm Password *</Text>
          <TextInput
            style={styles.input}
            placeholder="Re-enter password"
            placeholderTextColor={COLORS.textSecondary}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.registerBtn, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.registerBtnText}>{loading ? 'Creating Account...' : 'Create Account'}</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginBtnText}>
              Already have account?{' '}
              <Text style={styles.loginLink}>Login</Text>
            </Text>
          </TouchableOpacity>

        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingTop: 52, paddingHorizontal: 24, paddingBottom: 24 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 20,
  },
  backText: { fontSize: 20, color: COLORS.white },
  title: { fontSize: 28, fontWeight: 'bold', color: COLORS.white, marginBottom: 8 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary },
  roleToggle: {
    flexDirection: 'row', marginHorizontal: 24,
    backgroundColor: COLORS.card, borderRadius: 14,
    padding: 4, marginBottom: 24,
  },
  roleBtn: { flex: 1, padding: 12, borderRadius: 11, alignItems: 'center' },
  roleBtnActive: { backgroundColor: COLORS.primary },
  roleBtnText: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary },
  roleBtnTextActive: { color: COLORS.white, fontWeight: 'bold' },
  form: { paddingHorizontal: 24 },
  label: {
    fontSize: 13, fontWeight: '600', color: COLORS.textSecondary,
    marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  input: {
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 14, padding: 15, color: COLORS.white, fontSize: 15, marginBottom: 16,
  },
  phoneRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  countryCode: {
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 14, padding: 15, justifyContent: 'center',
  },
  countryCodeText: { color: COLORS.white, fontSize: 15 },
  phoneInput: {
    flex: 1, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 14, padding: 15, color: COLORS.white, fontSize: 15,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 13 },
  chipTextActive: { color: COLORS.white, fontWeight: 'bold' },
  registerBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    padding: 17, alignItems: 'center', marginBottom: 16, marginTop: 8,
  },
  registerBtnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  loginBtn: { alignItems: 'center', padding: 12 },
  loginBtnText: { fontSize: 14, color: COLORS.textSecondary },
  loginLink: { color: COLORS.primary, fontWeight: '600' },
});
