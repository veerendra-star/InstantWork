const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

let firebaseInitialized = false;

/**
 * Initialize Firebase Admin SDK using service account JSON.
 * File must be at: backend/firebase-service-account.json
 */
const initializeFirebase = () => {
  if (firebaseInitialized) return true;

  const serviceAccountPath = path.join(__dirname, '../../firebase-service-account.json');

  if (!fs.existsSync(serviceAccountPath)) {
    console.warn(
      '[Firebase] ⚠️  firebase-service-account.json not found!\n' +
      '  → Go to Firebase Console → Project Settings → Service Accounts\n' +
      '  → Click "Generate new private key" → Save as backend/firebase-service-account.json'
    );
    return false;
  }

  try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    console.log('[Firebase] Admin SDK initialized ✅');
    return true;
  } catch (err) {
    console.error('[Firebase] Failed to initialize Admin SDK:', err.message);
    return false;
  }
};

/**
 * Send a Firebase Cloud Messaging (FCM) push notification directly to device.
 * @param {string} fcmToken - The device FCM token
 * @param {string} title    - Notification title
 * @param {string} body     - Notification body
 * @param {object} data     - Optional string key-value data payload
 */
const sendFirebaseNotification = async (fcmToken, title, body, data = {}) => {
  if (!fcmToken) return;

  const ready = initializeFirebase();
  if (!ready) {
    console.warn('[Firebase] Skipping push — SDK not initialized.');
    return;
  }

  // FCM data values must all be strings
  const stringData = {};
  for (const [k, v] of Object.entries(data)) {
    stringData[k] = String(v);
  }

  const message = {
    token: fcmToken,
    notification: {
      title,
      body,
    },
    android: {
      priority: 'high',
      notification: {
        channelId: 'default',
        sound: 'default',
        color: '#C9A84C',
      },
    },
    apns: {
      payload: {
        aps: {
          sound: 'default',
          badge: 1,
        },
      },
    },
    data: stringData,
  };

  try {
    const response = await admin.messaging().send(message);
    console.log(`[Firebase Push] ✅ Sent successfully. Message ID: ${response}`);
  } catch (err) {
    console.error('[Firebase Push] ❌ Failed to send:', err.message);
    // Common errors:
    // registration-token-not-registered → user uninstalled app, remove token from DB
    // invalid-argument → bad token format
  }
};

module.exports = { sendFirebaseNotification, initializeFirebase };
