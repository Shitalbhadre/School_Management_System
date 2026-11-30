// routes/publicRoutes.js
const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// Get all home content (Public route - no authentication required)
router.get('/home-content', publicController.getHomeContent);

module.exports = router;