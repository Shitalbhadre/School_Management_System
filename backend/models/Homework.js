// models/Homework.js
const mongoose = require('mongoose');

const homeworkSchema = new mongoose.Schema({
  schoolId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School',
    required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  classId: {
    type: String,
    required: true,
    enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  dueDate: {
    type: Date,
    required: true
  }
}, { timestamps: true });

// Fast lookups: "homework for this class, newest first" (parent/student view)
homeworkSchema.index({ classId: 1, createdAt: -1 });
// Fast lookups: "homework I (this teacher) have assigned"
homeworkSchema.index({ teacherId: 1 });

module.exports = mongoose.model('Homework', homeworkSchema);