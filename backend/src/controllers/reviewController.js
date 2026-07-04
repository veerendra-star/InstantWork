const Review = require('../models/Review');
const User = require('../models/User');
const Booking = require('../models/Booking');

// POST /api/reviews - Submit a review for a booking
exports.createReview = async (req, res) => {
  try {
    const { bookingId, reviewedId, rating, reviewText } = req.body;
    const reviewerId = req.user.id;

    if (!bookingId || !reviewedId || !rating) {
      return res.status(400).json({ message: 'bookingId, reviewedId, and rating are required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Verify reviewer is part of the booking
    const isOwner = booking.owner.toString() === reviewerId;
    const isWorker = booking.worker.toString() === reviewerId;
    if (!isOwner && !isWorker) {
      return res.status(403).json({ message: 'Unauthorized to review this booking' });
    }

    // Create the review
    const review = await Review.create({
      reviewer: reviewerId,
      reviewed: reviewedId,
      booking: bookingId,
      rating,
      reviewText: reviewText || ''
    });

    // Calculate new average rating for reviewed user
    const reviews = await Review.find({ reviewed: reviewedId });
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;

    // Update user average rating
    const updateFields = { rating: averageRating };

    // If worker was reviewed, increment jobs done
    if (isOwner && reviewedId === booking.worker.toString()) {
      updateFields.$inc = { jobsDone: 1 };
    }

    await User.findByIdAndUpdate(reviewedId, updateFields);

    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/user/:id - Fetch all reviews left for a specific user
exports.getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ reviewed: req.params.id })
      .populate('reviewer', 'name avatarUrl role')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
