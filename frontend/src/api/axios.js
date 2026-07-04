import AsyncStorage from './safeStorage';
import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

let devIp = 'localhost';
if (Constants.expoConfig?.hostUri) {
  devIp = Constants.expoConfig.hostUri.split(':')[0];
} else if (Constants.manifest?.debuggerHost) {
  devIp = Constants.manifest.debuggerHost.split(':')[0];
} else {
  if (Platform.OS === 'android') {
    devIp = '10.0.2.2'; // Android Emulator local host alias
  } else {
    devIp = '10.244.231.28'; // Fallback to developer Wi-Fi IP
  }
}

const BASE_URL = `http://${devIp}:5000`;
console.log('Backend API Base URL:', BASE_URL);

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
