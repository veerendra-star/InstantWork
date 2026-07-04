const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: [
      'job_applied',
      'job_accepted',
      'job_rejected',
      'payment_sent',
      'payment_received',
      'payment_failed',
      'new_message',
      'job_reminder',
      'inactivity_reminder'
    ],
    required: true
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  data: { type: Object, default: {} },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);
