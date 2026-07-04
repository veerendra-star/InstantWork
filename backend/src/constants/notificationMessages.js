module.exports = {
  job_applied: {
    title: 'New Applicant',
    body: (workerName, jobTitle) => `${workerName} applied for ${jobTitle}.`
  },
  job_accepted: {
    title: 'Application Accepted',
    body: (jobTitle) => `Your application for "${jobTitle}" has been accepted!`
  },
  job_rejected: {
    title: 'Application Rejected',
    body: (jobTitle) => `Your application for "${jobTitle}" was not accepted.`
  },
  payment_received: {
    title: 'Payment Received',
    body: (amount, jobTitle) => `You received ₹${amount} for ${jobTitle}.`
  },
  payment_failed: {
    title: 'Payment Failed',
    body: (amount, jobTitle) => `Payment of ₹${amount} for ${jobTitle} has failed.`
  },
  new_message: {
    title: 'New Message',
    body: (senderName, messageText) => `${senderName}: ${messageText}`
  },
  job_reminder: {
    title: 'Stale Job Post',
    body: (jobTitle, days) => `Your job '${jobTitle}' has been open for ${days} days. Update or repost it to get more applicants.`
  },
  inactivity_reminder: {
    title: 'We miss you!',
    body: () => 'New jobs are waiting for you! Check what\'s nearby.'
  }
};
