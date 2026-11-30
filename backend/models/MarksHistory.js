// backend/models/MarksHistory.js
const mongoose = require('mongoose');

const marksHistorySchema = new mongoose.Schema(
  {
    marksId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Marks',
      required: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true
    },
    classId: String,
    subject: String,
    examType: String,
    evaluation: String,
    academicYear: String,
    previousValues: {
      marks: { type: Number, default: null },
      totalMarks: Number,
      attendanceStatus: String,
      remark: String
    },
    newValues: {
      marks: { type: Number, default: null },
      totalMarks: Number,
      attendanceStatus: String,
      remark: String
    },
    action: {
      type: String,
      enum: ['created', 'updated', 'deleted', 'submitted'],
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reason: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

marksHistorySchema.index({ marksId: 1, createdAt: -1 });

module.exports = mongoose.model('MarksHistory', marksHistorySchema);