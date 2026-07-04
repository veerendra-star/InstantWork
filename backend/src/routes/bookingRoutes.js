const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { 
  createBooking, getBookings, getBookingDetails, addMessage, deleteBooking, 
  updateBookingStatus, verifyOtp, updateWorkProof, markComplete, confirmCompletion, submitRating 
} = require('../controllers/bookingController');

router.post('/', auth, createBooking);
router.get('/', auth, getBookings);
router.get('/:id', auth, getBookingDetails);
router.post('/:id/messages', auth, addMessage);
router.delete('/:id', auth, deleteBooking);
router.put('/:id/status', auth, updateBookingStatus);
router.post('/:id/verify-otp', auth, verifyOtp);
router.put('/:id/work-proof', auth, updateWorkProof);
router.post('/:id/mark-complete', auth, markComplete);
router.post('/:id/confirm-completion', auth, confirmCompletion);
router.post('/:id/rating', auth, submitRating);

module.exports = router;