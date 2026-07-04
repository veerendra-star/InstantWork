const Job = require('../models/Job');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { sendPushNotification } = require('../services/notificationService');
const { job_applied, job_rejected } = require('../constants/notificationMessages');

exports.createJob = async (req, res) => {
  try {
    const job = await Job.create({ ...req.body, owner: req.user.id });

    // Notify all registered workers of the new job posting
    try {
      const workers = await User.find({ role: 'worker' });
      for (const w of workers) {
        await sendPushNotification(
          w._id,
          'inactivity_reminder', 
          'New Job Posted!',
          `A new job "${job.title}" is available in "${job.location || 'your area'}".`,
          { jobId: job._id.toString(), screen: 'JobDetail' }
        );
      }
    } catch (notifErr) {
      console.warn('Failed to broadcast new job notifications:', notifErr.message);
    }

    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'Active' })
      .populate('owner', 'name businessName location rating jobsDone')
      .populate('applicants.worker', 'name rating jobsDone skills');
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOwnerJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ owner: req.user.id })
      .populate('applicants.worker', 'name rating jobsDone skills');
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.applyJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    const alreadyApplied = job.applicants.find(a => a.worker.toString() === req.user.id);
    if (alreadyApplied) return res.status(400).json({ message: 'Already applied' });
    
    // Add to job applicants list
    job.applicants.push({ worker: req.user.id });
    await job.save();

    // Create a Pending Booking so it displays immediately in the worker's Jobs list
    await Booking.create({
      job: job._id,
      owner: job.owner,
      worker: req.user.id,
      status: 'Pending'
    });
    
    // Create notification for owner
    try {
      const worker = await User.findById(req.user.id);
      await sendPushNotification(
        job.owner,
        'job_applied',
        job_applied.title,
        job_applied.body(worker.name || 'A worker', job.title),
        { jobId: job._id.toString(), screen: 'ApplicantsTab' }
      );
    } catch (notifErr) {
      console.warn('Could not create job application notification:', notifErr.message);
    }

    res.json({ message: 'Applied successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectApplicant = async (req, res) => {
  try {
    const { jobId, workerId } = req.body;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    
    if (job.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const applicant = job.applicants.find(a => a.worker.toString() === workerId);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    applicant.status = 'Rejected';
    await job.save();

    // Trigger Notification for worker
    try {
      await sendPushNotification(
        workerId,
        'job_rejected',
        job_rejected.title,
        job_rejected.body(job.title),
        { jobId: job._id.toString(), screen: 'JobDetail' }
      );
    } catch (notifErr) {
      console.warn('Could not create job rejection notification:', notifErr.message);
    }

    res.json({ message: 'Applicant rejected successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!job) return res.status(404).json({ message: 'Job not found or unauthorized' });
    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};