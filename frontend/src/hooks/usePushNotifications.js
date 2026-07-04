import { useEffect, useRef } from 'react';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import api from '../api/axios';
import { navigationRef } from '../navigation/AppNavigator';

// Check if running inside the Expo Go app client
const isExpoGo = Constants.appOwnership === 'expo';

let Notifications = null;

// Dynamically require expo-notifications only if NOT running inside Expo Go
if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (err) {
    console.warn('[Push] Error setting notification handler:', err.message);
  }
} else {
  console.log('[Push] Running inside Expo Go. Dynamic imports bypassed to prevent crashes.');
}

/**
 * Standalone function to register the push token to backend.
 * Bypassed inside Expo Go client to prevent runtime crashes.
 */
export const registerPushToken = async () => {
  if (isExpoGo || !Notifications) {
    console.log('[Push] Registration bypassed (Expo Go or notifications package unavailable).');
    return null;
  }

  try {
    // 1. Android channel setup
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'InstantWork Notifications',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#C9A84C',
        sound: 'default',
      });
    }

    // 2. Check if physical device
    if (!Device.isDevice) {
      console.warn('[Push] Push notifications are only supported on physical devices.');
      return null;
    }

    // 3. Check/Request Permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('[Push] Permission not granted for push notifications.');
      return null;
    }

    // 4. Retrieve Expo Push Token
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;
    console.log('[Push] Retrieved Expo Push Token:', token);

    // 5. Send to backend
    await api.post('/api/notifications/push-token', { pushToken: token });
    console.log('[Push] Token successfully saved on backend.');

    return token;
  } catch (err) {
    console.warn('[Push] Failed to register push token:', err.message);
    return null;
  }
};

/**
 * Hook to set up foreground notification receipt and tap-to-navigate response listeners.
 */
export const usePushNotifications = () => {
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    if (isExpoGo || !Notifications) {
      console.log('[Push] usePushNotifications listeners bypassed.');
      return;
    }

    try {
      // 1. Foreground listener (notification received while app is running)
      notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
        console.log('[Push] Foreground notification received:', notification.request.content.title);
      });

      // 2. Response listener (user tapped notification to open the app)
      responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data || {};
        console.log('[Push] Notification tapped. Payload data:', data);

        const { screen, jobId, bookingId } = data;

        if (screen && navigationRef.isReady()) {
          try {
            navigationRef.navigate(screen, { jobId, bookingId });
            console.log(`[Push] Successfully navigated to ${screen} with parameters.`);
          } catch (navErr) {
            console.error('[Push] Navigation failed:', navErr.message);
          }
        }
      });
    } catch (err) {
      console.warn('[Push] Failed to initialize listeners:', err.message);
    }

    return () => {
      if (notificationListener.current && Notifications) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current && Notifications) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);
};
