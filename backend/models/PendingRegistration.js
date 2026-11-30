// ========================================
// FILE: backend/models/PendingRegistration.js
// ========================================
const mongoose = require('mongoose');

const pendingRegistrationSchema = new mongoose.Schema(
  {
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true
    },

    // ── Student details submitted at registration (not yet a real Student doc) ──
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true
    },
    class: {
      type: String,
      required: true,
      enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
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

    // ── Workflow state ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    rollNumberAssigned: {
      type: String,
      trim: true
    },
    rejectionReason: {
      type: String,
      trim: true
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date
  },
  { timestamps: true }
);

// Fast admin-dashboard queries: "give me pending ones for my school, newest first"
pendingRegistrationSchema.index({ schoolId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('PendingRegistration', pendingRegistrationSchema);