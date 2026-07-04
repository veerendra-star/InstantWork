import AsyncStorage from '@react-native-async-storage/async-storage';

const memoryDb = {};

const safeStorage = {
  getItem: async (key) => {
    try {
      const val = await AsyncStorage.getItem(key);
      return val;
    } catch (e) {
      console.warn(`[SafeStorage] getItem failed for key "${key}". Falling back to in-memory:`, e.message);
      return memoryDb[key] || null;
    }
  },
  setItem: async (key, value) => {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (e) {
      console.warn(`[SafeStorage] setItem failed for key "${key}". Falling back to in-memory:`, e.message);
      memoryDb[key] = value;
    }
  },
  removeItem: async (key) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn(`[SafeStorage] removeItem failed for key "${key}". Falling back to in-memory:`, e.message);
      delete memoryDb[key];
    }
  }
};

export default safeStorage;
