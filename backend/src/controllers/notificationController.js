const Notification = require('../models/Notification');
const User = require('../models/User');

// GET /api/notifications - Paginated list of notifications for the logged-in user, sorted newest first
exports.getNotifications = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const total = await Notification.countDocuments({ user: req.user.id });
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      notifications,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalNotifications: total
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/notifications/:id/read - Mark a single notification as read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/notifications/read-all - Mark all of user's notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/notifications/:id - Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!notification) {
      return res.status(200).json({ message: 'Notification already deleted or not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (err) {
    console.error('[deleteNotification Error]', err.message);
    res.status(500).json({ message: err.message });
  }
};

// POST /api/notifications/push-token - Save user push token
exports.savePushToken = async (req, res) => {
  try {
    const { pushToken } = req.body;
    if (!pushToken) {
      return res.status(400).json({ message: 'pushToken is required' });
    }

    await User.findByIdAndUpdate(req.user.id, {
      expoPushToken: pushToken
    });

    console.log(`[Push Token Saved] User ${req.user.id} → ${pushToken}`);
    res.json({ message: 'Push token saved successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
