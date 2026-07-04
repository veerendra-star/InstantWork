const Booking = require('../models/Booking');
const Job = require('../models/Job');
const User = require('../models/User');
const { sendPushNotification } = require('../services/notificationService');
const { job_accepted, new_message } = require('../constants/notificationMessages');

exports.createBooking = async (req, res) => {
  try {
    const { jobId, workerId } = req.body;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    
    // Find and update the existing Pending booking, or fallback create one
    let booking = await Booking.findOne({ job: jobId, worker: workerId });
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    if (booking) {
      booking.status = 'Accepted';
      booking.otp = otp;
      await booking.save();
    } else {
      booking = await Booking.create({ job: jobId, owner: req.user.id, worker: workerId, status: 'Accepted', otp });
    }
    
    const applicant = job.applicants.find(a => a.worker.toString() === workerId);
    if (applicant) applicant.status = 'Accepted';
    await job.save();

    // Create push notification for worker
    try {
      await sendPushNotification(
        workerId,
        'job_accepted',
        job_accepted.title,
        job_accepted.body(job.title),
        { jobId: job._id.toString(), bookingId: booking._id.toString(), screen: 'AcceptedWorker' }
      );
    } catch (notifErr) {
      console.warn('Could not send job acceptance push notification:', notifErr.message);
    }

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      $or: [{ owner: req.user.id }, { worker: req.user.id }]
    }).populate('job owner worker');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBookingDetails = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('job')
      .populate('owner', 'name phone businessName')
      .populate('worker', 'name phone skills rating')
      .populate('messages.sender', 'name role');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const booking = await Booking.findById(req.params.id).populate('job');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const senderId = req.user.id;
    const newMessage = {
      sender: senderId,
      text,
      time: new Date()
    };
    
    booking.messages.push(newMessage);
    await booking.save();

    // Determine the recipient ID
    const recipientId = senderId === booking.owner.toString() ? booking.worker : booking.owner;

    // Send push notification if recipient is not connected via Socket.io
    try {
      let recipientOnline = false;
      if (global.io) {
        // Query active sockets in the recipient's personal room
        const sockets = await global.io.in(recipientId.toString()).fetchSockets();
        recipientOnline = sockets.length > 0;
      }

      if (!recipientOnline) {
        const sender = await User.findById(senderId).select('name');
        await sendPushNotification(
          recipientId,
          'new_message',
          new_message.title,
          new_message.body(sender.name || 'User', text),
          { bookingId: booking._id.toString(), screen: 'ChatConversation' }
        );
      }
    } catch (notifErr) {
      console.warn('Could not send chat message push notification:', notifErr.message);
    }

    // Populate sender details for the returned message
    const updatedBooking = await Booking.findById(req.params.id)
      .populate('messages.sender', 'name role');
    
    const lastMsg = updatedBooking.messages[updatedBooking.messages.length - 1];

    if (global.io) {
      global.io.to(booking._id.toString()).emit('receiveMessage', lastMsg);
      console.log(`[Socket] Broadcasted message to room: ${booking._id}`);
    }
    
    res.status(201).json(updatedBooking.messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.owner.toString() !== req.user.id && booking.worker.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to delete this booking' });
    }

    await Booking.deleteOne({ _id: req.params.id });
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    console.error('[deleteBooking Error]', err.message);
    res.status(500).json({ message: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.owner.toString() !== req.user.id && booking.worker.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to update this booking status' });
    }

    booking.status = status;
    await booking.save();

    if (global.io) {
      global.io.to(booking._id.toString()).emit('bookingStatusUpdated', booking);
      console.log(`[Socket] Broadcasted booking status update to room: ${booking._id}`);
    }

    res.json(booking);
  } catch (err) {
    console.error('[updateBookingStatus Error]', err.message);
    res.status(500).json({ message: err.message });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { otp } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    booking.status = 'Started';
    booking.workStartTime = new Date();
    await booking.save();

    if (global.io) global.io.to(booking._id.toString()).emit('bookingStatusUpdated', booking);
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateWorkProof = async (req, res) => {
  try {
    const { photos, notes } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (photos && Array.isArray(photos)) {
      booking.workPhotos = [...(booking.workPhotos || []), ...photos];
    }
    if (notes) {
      booking.workNotes = booking.workNotes ? booking.workNotes + '\\n' + notes : notes;
    }
    await booking.save();

    if (global.io) global.io.to(booking._id.toString()).emit('bookingStatusUpdated', booking);
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markComplete = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.workerMarkedComplete = true;
    booking.workEndTime = new Date();
    await booking.save();

    if (global.io) global.io.to(booking._id.toString()).emit('bookingStatusUpdated', booking);
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.confirmCompletion = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.status = 'Completed';
    booking.paymentStatus = 'Released';
    await booking.save();

    if (global.io) global.io.to(booking._id.toString()).emit('bookingStatusUpdated', booking);
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.submitRating = async (req, res) => {
  try {
    const { role, rating, review } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.rating) booking.rating = {};
    if (!booking.reviews) booking.reviews = {};

    if (role === 'owner') {
      booking.rating.ownerToWorker = rating;
      booking.reviews.ownerToWorker = review;
    } else {
      booking.rating.workerToOwner = rating;
      booking.reviews.workerToOwner = review;
    }
    
    await booking.save();
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};