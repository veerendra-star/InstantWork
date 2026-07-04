const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { createReview, getUserReviews } = require('../controllers/reviewController');

router.post('/', auth, createReview);
router.get('/user/:id', auth, getUserReviews);

module.exports = router;
