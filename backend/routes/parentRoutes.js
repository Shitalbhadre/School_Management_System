// routes/parentRoutes.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const {
  getDashboard,
  submitHomework,
  getChildAttendanceHistory,
  getChildMarks,
  getComplaints,
  getNotices
} = require('../controllers/parentController');

router.use(protect);
router.use(authorize('parent'));

router.get('/dashboard', getDashboard);
router.post('/homework/:homeworkId/submit', upload.single('photo'), submitHomework);
router.get('/attendance/:studentId', getChildAttendanceHistory);
router.get('/marks/:studentId', getChildMarks);


router.get('/complaints', getComplaints);
router.get('/notices', getNotices);


module.exports = router;
