const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { sendPushNotification } = require('../services/notificationService');
const { payment_received, payment_failed } = require('../constants/notificationMessages');

exports.createPayment = async (req, res) => {
  try {
    const { bookingId, amount, upiId } = req.body;
    const booking = await Booking.findById(bookingId).populate('job');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    
    // Create payment entry
    const payment = await Payment.create({
      booking: bookingId,
      owner: req.user.id,
      worker: booking.worker,
      amount,
      status: 'Paid',
      upiId,
    });

    // Notify worker
    try {
      await sendPushNotification(
        booking.worker,
        'payment_received',
        payment_received.title,
        payment_received.body(amount, booking.job.title),
        { bookingId: bookingId.toString(), screen: 'EarningsTab' }
      );
    } catch (notifErr) {
      console.warn('Could not send payment notification to worker:', notifErr.message);
    }

    res.status(201).json(payment);
  } catch (err) {
    // Notify owner about payment failure
    try {
      await sendPushNotification(
        req.user.id,
        'payment_failed',
        payment_failed.title,
        payment_failed.body(req.body.amount || 0, 'Job'),
        { screen: 'PaymentTab' }
      );
    } catch (notifErr) {
      console.warn('Could not send payment failure notification to owner:', notifErr.message);
    }

    res.status(500).json({ message: err.message });
  }
};

exports.getPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      $or: [{ owner: req.user.id }, { worker: req.user.id }]
    })
    .populate('booking')
    .populate('owner', 'name businessName')
    .populate('worker', 'name')
    .sort({ createdAt: -1 });

    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
