const { Expo } = require('expo-server-sdk');
const Notification = require('../models/Notification');
const User = require('../models/User');

const expo = new Expo();

/**
 * Sends a push notification, saves it to the database, and emits a socket event.
 * 
 * @param {string} userId - The user ID to notify
 * @param {string} type - Notification type enum
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {object} data - Extra data payload
 */
const sendPushNotification = async (userId, type, title, body, data = {}) => {
  try {
    console.log(`[NotificationService] Preparing notification for user: ${userId}, type: ${type}`);

    // 1. Save to Database (In-App Notification History)
    const savedNotification = await Notification.create({
      user: userId,
      type,
      title,
      body,
      data
    });

    // 2. Emit Socket.io event for real-time in-app toast/UI update
    if (global.io) {
      global.io.to(userId.toString()).emit('notification', {
        id: savedNotification._id,
        type,
        title,
        body,
        data,
        createdAt: savedNotification.createdAt
      });
      console.log(`[NotificationService] Emitted socket event to user room: ${userId}`);
    }

    // 3. Fetch user and push token
    const user = await User.findById(userId);
    if (!user) {
      console.warn(`[NotificationService] User not found: ${userId}`);
      return savedNotification;
    }

    const token = user.expoPushToken;
    if (!token) {
      console.log(`[NotificationService] No push token registered for user: ${userId}`);
      return savedNotification;
    }

    // 4. Validate Token Format (must start with ExponentPushToken)
    if (!token.startsWith('ExponentPushToken')) {
      console.warn(`[NotificationService] Token does not start with ExponentPushToken: ${token}`);
      return savedNotification;
    }

    if (!Expo.isExpoPushToken(token)) {
      console.warn(`[NotificationService] Invalid Expo Push Token format: ${token}`);
      return savedNotification;
    }

    // 5. Send Push Notification using Expo SDK
    const message = {
      to: token,
      sound: 'default',
      title,
      body,
      data,
      priority: 'high',
      channelId: 'default'
    };

    const chunks = expo.chunkPushNotifications([message]);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (err) {
        console.error('[NotificationService] Error sending notification chunk:', err.message);
      }
    }

    // 6. Handle Push Tickets & Errors (e.g., DeviceNotRegistered)
    for (const ticket of tickets) {
      if (ticket.status === 'error') {
        console.error(`[NotificationService] Push ticket error: ${ticket.message}`);
        if (ticket.details && ticket.details.error === 'DeviceNotRegistered') {
          console.log(`[NotificationService] DeviceNotRegistered: Removing invalid token for user ${userId}`);
          user.expoPushToken = undefined;
          await user.save();
        }
      } else {
        console.log(`[NotificationService] Push sent successfully. Ticket ID: ${ticket.id}`);
      }
    }

    return savedNotification;
  } catch (err) {
    console.error('[NotificationService] sendPushNotification failed:', err.message);
  }
};

module.exports = {
  sendPushNotification
};
