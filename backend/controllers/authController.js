// controllers/authController.js
// PURPOSE: Handle all authentication logic (signup, login, forgot password)

const User = require('../models/User');
const Student = require('../models/Student');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');
const School = require('../models/School');
const PendingRegistration = require('../models/PendingRegistration');

// ==========================================
// @desc    Register Parent (student(s) stored as PENDING, not real Student docs yet)
// @route   POST /api/auth/register
// @access  Public
// ==========================================
exports.registerParent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      students // array: [{ name, class, dateOfBirth, gender }, ...] — one parent can register multiple children
    } = req.body;

    // ── VALIDATION ──────────────────────────────────────────────────────
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required parent fields'
      });
    }

    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one student'
      });
    }

    for (const student of students) {
      if (!student.name || !student.class || !student.dateOfBirth || !student.gender) {
        return res.status(400).json({
          success: false,
          message: 'Please provide all required student fields for each student'
        });
      }
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Auto-detect the school (single-school deployment)
    const school = await School.findOne();
    if (!school) {
      return res.status(500).json({
        success: false,
        message: 'School is not configured yet. Please contact the admin.'
      });
    }
    const schoolId = school._id;

    // 1. Create parent — NOT approved, and students[] stays empty for now
    const parent = await User.create({
      name,
      email,
      password,
      phone,
      role: 'parent',
      schoolId,
      isApproved: false
    });

    // 2. Store each child's details as its own PENDING registration —
    //    no Student doc is created yet. Admin reviews and approves each
    //    child individually (each gets its own official roll number).
    await PendingRegistration.insertMany(
      students.map((student) => ({
        parentId: parent._id,
        schoolId,
        studentName: student.name,
        class: student.class,
        dateOfBirth: student.dateOfBirth,
        gender: student.gender,
        status: 'pending'
      }))
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please wait for admin approval.',
      data: {
        name: parent.name,
        email: parent.email
      }
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// ── Everything below (login, getMe, forgotPassword, resetPassword, updatePassword, logout) ──
// ── stays EXACTLY as it already is in your file — no changes needed. ──

// ==========================================
// @desc    Login User (Admin/Teacher/Parent)
// @route   POST /api/auth/login
// @access  Public
// ==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Find user & include password (normally excluded)
    const user = await User.findOne({ email })
      .select('+password')
      .populate('students', 'name class');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact admin.'
      });
    }

    // CRITICAL: Check approval status for parents
    if (user.role === 'parent' && !user.isApproved) {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending admin approval'
      });
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save();

    // Generate token
    const token = user.getSignedJwtToken();

    // Remove password from response
    user.password = undefined;

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        schoolId: user.schoolId,
        students: user.students,
        teacherDetails: user.teacherDetails
      }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Get Current Logged In User
// @route   GET /api/auth/me
// @access  Private
// ==========================================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('students', 'name class rollNumber photo');

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user data'
    });
  }
};

// ==========================================
// @desc    Forgot Password
// @route   POST /api/auth/forgotpassword
// @access  Public
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email address'
      });
    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user found with this email'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Set expire time (10 minutes)
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    // Save user
    await user.save({ validateBeforeSave: false });

    // Create reset URL (frontend URL)
    const resetUrl =
`${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

    const message = `Dear ${user.name},

You requested a password reset for Godamgaon Vidya Vahini.

Please click the link below to reset your password:
${resetUrl}

This link will expire in 10 minutes.

If you didn't request this, please ignore this email.

Regards,
Godamgaon Vidya Vahini Team`;

    try {
      await sendEmail({
        email: user.email,
        subject: 'Password Reset Request - Godamgaon Vidya Vahini',
        message
      });

      res.status(200).json({
        success: true,
        message: 'Password reset link sent to your email',
        // Include this only in development for testing
        ...(process.env.NODE_ENV === 'development' && { resetToken })
      });

    } catch (emailError) {
      console.error('Email Send Error:', emailError);

      // Reset token fields on email failure
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      return res.status(500).json({
        success: false,
        message: 'Email could not be sent. Please try again later.',
        error: emailError.message
      });
    }

  } catch (error) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Reset Password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
// ==========================================
exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    // Validate password
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a new password'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    // Find user with valid token
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    // Generate new token for auto-login
    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
      token
    });

  } catch (error) {
    console.error('Reset Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'Password reset failed',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Update Password (for logged-in users)
// @route   PUT /api/auth/updatepassword
// @access  Private
// ==========================================
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    // Get user with password
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Generate new token
    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      token
    });

  } catch (error) {
    console.error('Update Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update password',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Logout User
// @route   GET /api/auth/logout
// @access  Private
// ==========================================
exports.logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};