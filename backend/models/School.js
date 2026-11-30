
// ========================================
// FILE 3: backend/models/School.js
// ========================================
const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'School name is required'],
    trim: true
  },
  type: {
    type: String,
    enum: ['ZPP', 'Private', 'Aided'],
    default: 'ZPP'
  },
  logo: {
    type: String,
    default: '/uploads/default-school-logo.png'
  },
  bannerImage: {
    type: String,
    default: '/uploads/default-banner.jpg'
  },
  address: {
    village: {
      type: String,
      required: true
    },
    taluka: {
      type: String,
      required: true
    },
    district: {
      type: String,
      required: true
    },
    state: {
      type: String,
      default: 'Maharashtra'
    },
    pincode: {
      type: String,
      required: true
    }
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  established: {
    type: Date
  },
  dailyThought: {
    text: {
      type: String,
      default: 'शिक्षा हे सर्वात मोठे धन आहे'
    },
    author: {
      type: String,
      default: 'संत तुकाराम'
    },
    updatedAt: Date
  },
  motivationalVideo: {
    url: String,
    title: String,
    updatedAt: Date
  },
  timings: {
    startTime: {
      type: String,
      default: '09:00 AM'
    },
    endTime: {
      type: String,
      default: '04:00 PM'
    }
  },
  currentAcademicYear: {
    type: String,
    default: '2024-2025'
  },
  stats: {
    totalStudents: {
      type: Number,
      default: 0
    },
    totalTeachers: {
      type: Number,
      default: 0
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('School', schoolSchema);