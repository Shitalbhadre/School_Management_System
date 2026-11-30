// routes/teacherRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const marksUpload = require('../middleware/marksUpload');

const {
  getDashboardStats,
  getTeacherStudents,
  getStudentsByClass,
  markAttendance,
  getAttendance,
  getAttendanceHistory,
  createHomework,
  getHomework,
  updateHomework,
  deleteHomework,
  getSubmissionsForHomework,
  reviewSubmission,
  getMarksConfig,
  getBulkMarksSheet,
  saveBulkMarks,
  submitMarksSheet,
  getMarksSummary,
  getMarksStats,
  getResultCard,
  exportResultCSV,
  exportResultExcel,
  exportResultPDF,
  deleteMarksEntry,
  getMarksHistory,
  uploadAnswerSheet,
  createComplaint,
  getComplaints,
  createNotice,
  getNotices,
  getStudentsMarksOverview,
  getStudentProfile

} = require('../controllers/teacherController');

// Middleware to check if user is a teacher
const isTeacher = (req, res, next) => {
  if (req.user.role !== 'teacher') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only teachers can access this route.'
    });
  }
  next();
};

// All routes require authentication and teacher role
router.use(protect);
router.use(isTeacher);

// Dashboard
router.get('/dashboard-stats', getDashboardStats);

// Students
router.get('/students', getTeacherStudents);
router.get('/students/:classId', getStudentsByClass);

// Attendance
router.post('/attendance', markAttendance);
router.get('/attendance/:classId/:date', getAttendance);
router.get('/attendance-history/:classId', getAttendanceHistory);

// Homework
router.post('/homework', createHomework);
router.get('/homework/:classId', getHomework);
router.put('/homework/:id', updateHomework);
router.delete('/homework/:id', deleteHomework);

// Homework Submissions (review)
router.get('/homework/:homeworkId/submissions', getSubmissionsForHomework);
router.put('/submissions/:id/review', reviewSubmission);

// Marks
// NOTE: specific paths ('config', 'sheet', 'stats', 'results', 'export')
// must be registered BEFORE the generic '/marks/:classId/:subject' route,
// or Express will match them as a classId value instead.
router.get('/marks/config', getMarksConfig);
router.get('/marks/sheet/:classId/:subject/:examType/:evaluation', getBulkMarksSheet);
router.post('/marks/bulk', saveBulkMarks);
router.put('/marks/submit', submitMarksSheet);
router.get('/marks/stats/:classId/:subject', getMarksStats);
router.get('/marks/results/:classId/:subject', getResultCard);
router.get('/marks/export/csv/:classId/:subject', exportResultCSV);
router.get('/marks/export/excel/:classId/:subject', exportResultExcel);
router.get('/marks/export/pdf/:classId/:subject', exportResultPDF);
router.get('/marks/:classId/:subject', getMarksSummary);
router.delete('/marks/:id', deleteMarksEntry);
router.get('/marks/:id/history', getMarksHistory);
router.post('/marks/:id/answer-sheet', marksUpload.single('answerSheet'), uploadAnswerSheet);

router.get('/marks/overview', getStudentsMarksOverview);
router.get('/students/:studentId/profile', getStudentProfile);

// Complaints
router.post('/complaints', createComplaint);
router.get('/complaints', getComplaints);

// Notices
router.post('/notices', createNotice);
router.get('/notices', getNotices);

module.exports = router;