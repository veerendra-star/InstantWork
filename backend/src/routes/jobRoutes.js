const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { createJob, getJobs, getOwnerJobs, applyJob, deleteJob, rejectApplicant } = require('../controllers/jobController');

router.get('/', auth, getJobs);
router.post('/', auth, createJob);
router.get('/my', auth, getOwnerJobs);
router.post('/reject-applicant', auth, rejectApplicant);
router.post('/:id/apply', auth, applyJob);
router.delete('/:id', auth, deleteJob);

module.exports = router;