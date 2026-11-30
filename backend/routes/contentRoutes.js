const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");

const {
  getHomeContent,
  getAllThoughts,
  createThought,
  deleteThought,
  getAllVideos,
  createVideo,
  deleteVideo,
  getAllSuccessStories,
  createSuccessStory,
  deleteSuccessStory,
  getAllAnnouncements,
  createAnnouncement,
  deleteAnnouncement
} = require("../controllers/contentController");

// ===== PUBLIC ROUTES (No authentication required) =====
router.get("/home-content", getHomeContent);        // Get all content for homepage
router.get("/thoughts", getAllThoughts);
router.get("/videos", getAllVideos);
router.get("/success-stories", getAllSuccessStories);
router.get("/announcements", getAllAnnouncements);

// ===== ADMIN ONLY ROUTES (Authentication required) =====
router.use(protect);  // All routes below this require authentication

// Thoughts
router.post("/thoughts", createThought);
router.delete("/thoughts/:id", deleteThought);

// Videos
router.post("/videos", createVideo);
router.delete("/videos/:id", deleteVideo);

// Success Stories
router.post("/success-stories", createSuccessStory);
router.delete("/success-stories/:id", deleteSuccessStory);

// Announcements
router.post("/announcements", createAnnouncement);
router.delete("/announcements/:id", deleteAnnouncement);

module.exports = router;