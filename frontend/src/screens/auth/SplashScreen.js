import React, { useEffect, useContext } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { AuthContext } from '../../context/AuthContext';

export default function SplashScreen({ navigation }) {
  const { token, user, loading } = useContext(AuthContext);

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        if (token && user) {
          if (user.role === 'owner') {
            navigation.replace('OwnerHome');
          } else {
            navigation.replace('WorkerHome');
          }
        } else {
          navigation.replace('Login');
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [loading, token, user]);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🍴</Text>
      <Text style={styles.appName}>CaterLink</Text>
      <Text style={styles.tagline}>Connect. Work. Earn.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { fontSize: 64, marginBottom: 16 },
  appName: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
});