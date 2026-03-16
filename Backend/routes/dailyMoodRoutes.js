const express = require('express');
const {
  getTodaysQuiz,
  submitDailyQuiz,
  getMoodHistory,
  getMoodAnalytics,
  getDailyQuizStatus
} = require('../controllers/dailyMoodController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected (require authentication)
router.use(protect);

// Daily mood quiz routes
router.get('/today', getTodaysQuiz);
router.post('/submit', submitDailyQuiz);
router.get('/status', getDailyQuizStatus);
router.get('/history', getMoodHistory);
router.get('/analytics', getMoodAnalytics);

module.exports = router;
