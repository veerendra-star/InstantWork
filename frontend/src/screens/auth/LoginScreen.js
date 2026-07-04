import React, { useState, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';

export default function LoginScreen({ navigation }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('worker');
  const { login } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.logo}>🍴</Text>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Login to your account</Text>
        </View>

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
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="+91 98765 43210"
            placeholderTextColor={COLORS.textSecondary}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter password"
            placeholderTextColor={COLORS.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.loginBtn, loading && { opacity: 0.7 }]}
            onPress={async () => {
              if (!phone || !password) {
                Alert.alert('Error', 'Please enter phone number and password');
                return;
              }
              setLoading(true);
              const result = await login(phone, password);
              setLoading(false);
              if (result.success) {
                if (result.user.role === 'owner') {
                  navigation.replace('OwnerHome');
                } else {
                  navigation.replace('WorkerHome');
                }
              } else {
                Alert.alert('Login Failed', result.message);
              }
            }}
            disabled={loading}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.loginBtnText}>Login</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerBtn}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.registerBtnText}>
              Don't have account?{' '}
              <Text style={styles.registerLink}>Sign Up</Text>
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
  header: { alignItems: 'center', paddingTop: 60, paddingBottom: 32 },
  logo: { fontSize: 52, marginBottom: 16 },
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
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 24 },
  forgotText: { color: COLORS.primary, fontSize: 13, fontWeight: '500' },
  loginBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    padding: 17, alignItems: 'center', marginBottom: 16,
  },
  loginBtnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  registerBtn: { alignItems: 'center', padding: 12 },
  registerBtnText: { fontSize: 14, color: COLORS.textSecondary },
  registerLink: { color: COLORS.primary, fontWeight: '600' },
});

