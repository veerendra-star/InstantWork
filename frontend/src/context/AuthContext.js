import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '../api/safeStorage';
import api from '../api/axios';
import { registerPushToken } from '../hooks/usePushNotifications';
import { AppState } from 'react-native';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredData();

    // App state listener for lightweight heartbeat route on app foreground
    const handleAppStateChange = async (nextAppState) => {
      if (nextAppState === 'active') {
        const storedToken = await AsyncStorage.getItem('token');
        if (storedToken) {
          try {
            await api.patch('/api/auth/heartbeat');
            console.log('[Heartbeat] App foreground - updated lastActiveAt');
          } catch (err) {
            console.warn('[Heartbeat] Failed to send heartbeat:', err.message);
          }
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  const refreshUser = async () => {
    try {
      const profileRes = await api.get('/api/auth/me');
      const userData = {
        id: profileRes.data._id,
        name: profileRes.data.name,
        role: profileRes.data.role,
        location: profileRes.data.location,
        businessName: profileRes.data.businessName,
        businessType: profileRes.data.businessType,
        skills: profileRes.data.skills,
        rating: profileRes.data.rating,
        jobsDone: profileRes.data.jobsDone,
        avatarUrl: profileRes.data.avatarUrl,
        kycDocUrl: profileRes.data.kycDocUrl,
        emergencyContacts: profileRes.data.emergencyContacts
      };
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch (err) {
      console.warn('Could not refresh user profile:', err.message);
    }
  };

  const loadStoredData = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        
        // Background refresh from backend
        try {
          await api.get('/api/auth/me', {
            headers: { Authorization: `Bearer ${storedToken}` }
          }).then(async (profileRes) => {
            const userData = {
              id: profileRes.data._id,
              name: profileRes.data.name,
              role: profileRes.data.role,
              location: profileRes.data.location,
              businessName: profileRes.data.businessName,
              businessType: profileRes.data.businessType,
              skills: profileRes.data.skills,
              rating: profileRes.data.rating,
              jobsDone: profileRes.data.jobsDone,
              avatarUrl: profileRes.data.avatarUrl,
              kycDocUrl: profileRes.data.kycDocUrl,
              emergencyContacts: profileRes.data.emergencyContacts
            };
            await AsyncStorage.setItem('user', JSON.stringify(userData));
            setUser(userData);
          });
        } catch (refreshErr) {
          console.warn('Could not background-refresh user profile:', refreshErr.message);
        }

        // Re-register push token in case it changed
        registerPushToken().catch(() => {});
      }
    } catch (e) {
      console.error('Error loading stored auth data:', e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (phone, password) => {
    try {
      const response = await api.post('/api/auth/login', { phone, password });
      const { token: userToken, user: userData } = response.data;
      
      await AsyncStorage.setItem('token', userToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      setToken(userToken);
      setUser(userData);

      // Register push notification token after login
      registerPushToken().catch(() => {});

      return { success: true, user: userData };
    } catch (error) {
      console.error('Login error:', error);
      const message = error.response?.data?.message || 'Login failed. Please check credentials.';
      return { success: false, message };
    }
  };

  const register = async (signUpData) => {
    try {
      const response = await api.post('/api/auth/register', signUpData);
      const { token: userToken, user: userData } = response.data;
      
      await AsyncStorage.setItem('token', userToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      setToken(userToken);
      setUser(userData);

      // Register push notification token after registration
      registerPushToken().catch(() => {});

      return { success: true, user: userData };
    } catch (error) {
      console.error('Registration error:', error);
      const message = error.response?.data?.message || 'Registration failed.';
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      setToken(null);
      setUser(null);
    } catch (e) {
      console.error('Error logging out:', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
