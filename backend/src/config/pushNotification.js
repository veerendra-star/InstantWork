const { Expo } = require('expo-server-sdk');

const expo = new Expo();

/**
 * Send a push notification via Expo's Push Service.
 * Expo internally routes to FCM (Android) and APNs (iOS).
 *
 * @param {string} pushToken - Expo push token (ExponentPushToken[xxx])
 * @param {string} title     - Notification title
 * @param {string} body      - Notification body
 * @param {object} data      - Optional extra data payload
 */
const sendPushNotification = async (pushToken, title, body, data = {}) => {
  if (!pushToken) return;

  if (!Expo.isExpoPushToken(pushToken)) {
    console.warn(`[Push] Invalid Expo push token: ${pushToken}`);
    return;
  }

  const message = {
    to: pushToken,
    sound: 'default',
    title,
    body,
    data,
    priority: 'high',
    channelId: 'default',
  };

  try {
    const chunks = expo.chunkPushNotifications([message]);
    for (const chunk of chunks) {
      const receipts = await expo.sendPushNotificationsAsync(chunk);
      for (const receipt of receipts) {
        if (receipt.status === 'error') {
          console.error(`[Push] ❌ Error: ${receipt.message}`, receipt.details);
        } else {
          console.log(`[Push] ✅ Sent to ${pushToken.slice(0, 35)}...`);
        }
      }
    }
  } catch (err) {
    console.error('[Push] Send failed:', err.message);
  }
};

module.exports = { sendPushNotification };
