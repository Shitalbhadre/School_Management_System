const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  createTeacher,
  getPendingRegistrations,
  getPendingRegistrationById,
  approveRegistration,
  rejectRegistration,
  getAllTeachers,
  deleteTeacher,
  getAllParents,
  deleteParent,
  getAllStudents,
  getDashboardStats,
  getStudentsMarksOverview,
  getAllNotices,
  updateNotice,
  reviewNotice,
  deleteNotice
} = require('../controllers/adminController');

router.use(protect);
router.use(authorize('admin'));
router.get('/marks-overview', getStudentsMarksOverview);

// Teacher routes
router.post('/teachers', createTeacher);
router.get('/teachers', getAllTeachers);
router.delete('/teachers/:id', deleteTeacher);

// Parent routes
router.get('/parents', getAllParents);
router.delete('/parents/:id', deleteParent);

// Pending registration routes (replaces old /parents/pending routes)
router.get('/registrations/pending', getPendingRegistrations);
router.get('/registrations/:id', getPendingRegistrationById);
router.put('/registrations/:id/approve', approveRegistration);
router.put('/registrations/:id/reject', rejectRegistration);


// Notice management
router.get('/notices', getAllNotices);
router.put('/notices/:id', updateNotice);
router.put('/notices/:id/review', reviewNotice);
router.delete('/notices/:id', deleteNotice);


// Student routes
router.get('/students', getAllStudents);

// Dashboard stats
router.get('/stats', getDashboardStats);

module.exports = router;