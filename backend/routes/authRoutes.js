// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  registerParent,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  updatePassword,
  logout
} = require('../controllers/authController');

// ==========================================
// PUBLIC ROUTES (No authentication needed)
// ==========================================
router.post('/register', registerParent);
router.post('/login', login);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);

// ==========================================
// PROTECTED ROUTES (Authentication required)
// ==========================================
router.use(protect); // All routes below this need authentication

router.get('/me', getMe);
router.put('/updatepassword', updatePassword);
router.get('/logout', logout);

module.exports = router;
