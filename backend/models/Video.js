// ============================================
// models/videos.js
// ============================================
const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Video title is required']
  },
  url: {
    type: String,
    required: [true, 'Video URL is required']
  },
  description: {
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

module.exports = mongoose.model('Video', videoSchema);