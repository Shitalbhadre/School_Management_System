// ============================================
// models/successStory.js
// ============================================
const mongoose = require('mongoose');

const successStorySchema = new mongoose.Schema({
  studentName: {
    type: String,
    required: [true, 'Student name is required']
  },
  batch: {
    type: String,
    required: [true, 'Batch is required']
  },
  achievement: {
    type: String,
    required: [true, 'Achievement is required']
  },
  story: {
    type: String,
    required: [true, 'Story is required']
  },
  currentStatus: {
    type: String,
    required: [true, 'Current status is required']
  },
  photo: {
    type: String
  },
  date: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('SuccessStory', successStorySchema);