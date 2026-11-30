// controllers/contentController.js
const Thought = require('../models/Thought');
const Video = require('../models/Video');
const SuccessStory = require('../models/SuccessStory');
const Announcement = require('../models/Announcement');

// ============ HOME CONTENT (ALL IN ONE) ============
exports.getHomeContent = async (req, res) => {
  try {
    const [thoughts, videos, successStories, announcements] = await Promise.all([
      Thought.find().sort({ createdAt: -1 }).limit(10),
      Video.find().sort({ createdAt: -1 }).limit(10),
      SuccessStory.find().sort({ createdAt: -1 }).limit(10),
      Announcement.find().sort({ createdAt: -1 }).limit(10)
    ]);

    res.status(200).json({
      success: true,
      data: {
        thoughts,
        videos,
        successStories,
        announcements
      }
    });
  } catch (error) {
    console.error('Error fetching home content:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ THOUGHTS ============
exports.getAllThoughts = async (req, res) => {
  try {
    const thoughts = await Thought.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: thoughts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createThought = async (req, res) => {
  try {
    const thought = await Thought.create(req.body);
    res.status(201).json({ success: true, data: thought });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteThought = async (req, res) => {
  try {
    await Thought.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Thought deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ VIDEOS ============
exports.getAllVideos = async (req, res) => {
  try {
    const videos = await Video.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: videos });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createVideo = async (req, res) => {
  try {
    const video = await Video.create(req.body);
    res.status(201).json({ success: true, data: video });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteVideo = async (req, res) => {
  try {
    await Video.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ SUCCESS STORIES ============
exports.getAllSuccessStories = async (req, res) => {
  try {
    const stories = await SuccessStory.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: stories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSuccessStory = async (req, res) => {
  try {
    const story = await SuccessStory.create(req.body);
    res.status(201).json({ success: true, data: story });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteSuccessStory = async (req, res) => {
  try {
    await SuccessStory.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Success story deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ ANNOUNCEMENTS ============
exports.getAllAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.create(req.body);
    res.status(201).json({ success: true, data: announcement });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteAnnouncement = async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};