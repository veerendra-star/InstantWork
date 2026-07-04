const cron = require('node-cron');
const Job = require('../models/Job');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { sendPushNotification } = require('../services/notificationService');
const { job_reminder, inactivity_reminder } = require('../constants/notificationMessages');

/**
 * Initializes and schedules reminder cron jobs.
 * Scheduled to run once daily at 9:00 AM.
 */
const initReminderCron = () => {
  // Cron expression: 0 9 * * * (runs at 9:00 AM every day)
  cron.schedule('0 9 * * *', async () => {
    console.log('[ReminderCron] Running scheduled daily reminders...');

    try {
      await sendStaleJobReminders();
      await sendInactivityReminders();
    } catch (err) {
      console.error('[ReminderCron] Error running daily reminders:', err.message);
    }
  });

  console.log('[ReminderCron] Cron scheduler initialized (scheduled daily at 9 AM) ✅');
};

/**
 * Helper to notify owners of stale jobs (open for > 5 days with no bookings).
 */
const sendStaleJobReminders = async () => {
  try {
    const activeBookings = await Booking.find({}).select('job');
    const bookedJobIds = activeBookings.map(b => b.job ? b.job.toString() : '');

    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const staleJobs = await Job.find({
      _id: { $nin: bookedJobIds },
      status: { $in: ['Active', 'open', 'active'] },
      createdAt: { $lt: fiveDaysAgo }
    });

    console.log(`[ReminderCron] Found ${staleJobs.length} stale job postings.`);

    for (const job of staleJobs) {
      const daysOpen = Math.floor((Date.now() - job.createdAt) / (24 * 60 * 60 * 1000));
      await sendPushNotification(
        job.owner,
        'job_reminder',
        job_reminder.title,
        job_reminder.body(job.title, daysOpen),
        { jobId: job._id.toString(), screen: 'JobsTab' }
      );
    }
  } catch (err) {
    console.error('[ReminderCron] sendStaleJobReminders failed:', err.message);
  }
};

/**
 * Helper to notify inactive workers who haven't opened the app for > 7 days.
 */
const sendInactivityReminders = async () => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const inactiveWorkers = await User.find({
      role: 'worker',
      lastActiveAt: { $lt: sevenDaysAgo }
    });

    console.log(`[ReminderCron] Found ${inactiveWorkers.length} inactive workers.`);

    for (const worker of inactiveWorkers) {
      await sendPushNotification(
        worker._id,
        'inactivity_reminder',
        inactivity_reminder.title,
        inactivity_reminder.body(),
        { screen: 'HomeTab' }
      );
    }
  } catch (err) {
    console.error('[ReminderCron] sendInactivityReminders failed:', err.message);
  }
};

module.exports = {
  initReminderCron,
  sendStaleJobReminders, // exported for manual testing/validation if needed
  sendInactivityReminders
};
