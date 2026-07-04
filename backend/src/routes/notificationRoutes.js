const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  savePushToken
} = require('../controllers/notificationController');

router.get('/', auth, getNotifications);
router.post('/push-token', auth, savePushToken);
router.patch('/read-all', auth, markAllAsRead);
router.patch('/:id/read', auth, markAsRead);
router.delete('/:id', auth, deleteNotification);

module.exports = router;
