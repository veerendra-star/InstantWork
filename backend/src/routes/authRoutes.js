const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { register, login, getMe, updateProfile, uploadImage, heartbeat, getUserProfile } = require('../controllers/authController');
const { upload } = require('../config/cloudinaryConfig');

router.post('/register', register);
router.post('/login', login);
router.get('/me', auth, getMe);
router.get('/profile/:id', auth, getUserProfile);
router.put('/profile', auth, updateProfile);
router.patch('/heartbeat', auth, heartbeat);
router.post('/upload', auth, upload.single('image'), uploadImage);

module.exports = router;