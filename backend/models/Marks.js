// backend/models/Marks.js
const mongoose = require('mongoose');
const { EXAM_TYPES, ATTENDANCE_STATUSES } = require('../config/marksConfig');

const marksSchema = new mongoose.Schema(
  {
    // NOTE: fixed from ref: 'User' -> ref: 'Student'. Students live in the
    // Student model (name, rollNumber, class), not User. The old ref meant
    // .populate('studentId', 'name rollNumber') was silently returning
    // nothing useful.
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    classId: {
      type: String,
      required: true
    },
    subject: {
      type: String,
      required: true
    },
    examType: {
      type: String,
      enum: EXAM_TYPES,
      required: true
    },
    // e.g. "Written Exam", "Assignment" - one document per evaluation,
    // per student, per exam. This is what the unique index below enforces.
    evaluation: {
      type: String,
      required: true
    },
    academicYear: {
      type: String,
      required: true // e.g. "2026-27"
    },
    marks: {
      type: Number,
      default: null, // null when attendanceStatus !== 'present' (shown as "AB")
      validate: {
        validator: function (v) {
          if (this.attendanceStatus !== 'present') return v === null || v === undefined;
          return v !== null && v !== undefined && v >= 0 && v <= this.totalMarks;
        },
        message: 'Marks must be between 0 and totalMarks when present, or blank when absent/medical/leave'
      }
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1
    },
    attendanceStatus: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      default: 'present'
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'locked'],
      default: 'draft'
    },
    remark: {
      type: String,
      default: ''
    },
    answerSheetUrl: {
      type: String,
      default: ''
    },
    submittedAt: {
      type: Date,
      default: null
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

// One evaluation entry per student, per class/subject/exam/evaluation/year.
// Prevents the exact duplicate-entry problem called out in the spec.
marksSchema.index(
  { studentId: 1, classId: 1, subject: 1, examType: 1, evaluation: 1, academicYear: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

module.exports = mongoose.model('Marks', marksSchema);