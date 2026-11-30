// ========================================
// FILE: backend/models/Student.js
// ========================================
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true
  },
  photo: {
    type: String,
    default: '/uploads/default-student.png'
  },
  rollNumber: {
    type: String,
    unique: true,
    sparse: true
},
  class: {
    type: String,
    required: [true, 'Class is required'],
    enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
  },
  academicYear: {
    type: String,
    required: true,
    default: '2024-2025'
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  schoolId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School',
    required: true
  },
  parents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  address: {
    village: String,
    taluka: String,
    district: String,
    pincode: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  admissionDate: {
    type: Date,
    default: Date.now
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  previousSchool: {
    name: String,
    lastClass: String
  },
  status: {
    type: String,
    enum: ["Pending", "Approved"],
    default: "Pending"
},
  teacherRemarks: [{
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    remark: String,
    date: {
      type: Date,
      default: Date.now
    }
  }],
  stats: {
    attendancePercentage: {
      type: Number,
      default: 0
    },
    totalPresent: {
      type: Number,
      default: 0
    },
    totalAbsent: {
      type: Number,
      default: 0
    },
    pendingHomework: {
      type: Number,
      default: 0
    },
    // ── NEW: tracks whether a low-attendance (<50%) alert has already
    // been sent to the parent for the CURRENT dip, so we don't email/SMS
    // them every single day the student stays below the threshold.
    // Reset to false once attendance recovers to >=50%, so a future
    // drop below 50% triggers a fresh alert.
    lowAttendanceAlertSent: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

studentSchema.index({ schoolId: 1, class: 1 });
studentSchema.index({ rollNumber: 1 });

module.exports = mongoose.model('Student', studentSchema);