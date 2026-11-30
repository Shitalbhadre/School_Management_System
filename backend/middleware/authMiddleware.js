// middleware/authMiddleware.js
// PURPOSE: Protect routes & implement role-based access control

const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ==========================================
// MIDDLEWARE 1: Verify JWT Token
// Checks if user is logged in
// ==========================================
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check if user is active
      if (!req.user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Account deactivated'
        });
      }

      next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Token expired or invalid'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

// ==========================================
// MIDDLEWARE 2: Role-Based Access Control
// Usage: authorize('admin', 'teacher')
// ==========================================
exports.authorize = (...roles) => {
  return (req, res, next) => {
    console.log("ROLE:", req.user.role);
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route`
      });
    }
    next();
  };
};

// ==========================================
// MIDDLEWARE 3: School-Level Data Isolation
// Ensures users can only access data from their school
// ==========================================
exports.checkSchoolAccess = (req, res, next) => {
  // Get schoolId from request params or body
  const requestedSchoolId = req.params.schoolId || req.body.schoolId;

  // Admin can access any school (for super admin in future)
  if (req.user.role === 'admin') {
    return next();
  }

  // Check if user's school matches requested school
  if (requestedSchoolId && req.user.schoolId.toString() !== requestedSchoolId) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this school data'
    });
  }

  next();
};

// ==========================================
// MIDDLEWARE 4: Check Approval Status
// For parents who need admin approval
// ==========================================
exports.checkApproval = (req, res, next) => {
  if (req.user.role === 'parent' && !req.user.isApproved) {
    return res.status(403).json({
      success: false,
      message: 'Your account is pending approval'
    });
  }
  next();
};

// Restrict to specific roles
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`
      });
    }
    next();
  };
};