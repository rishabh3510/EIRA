const express = require('express');
const {
  getWellnessGames,
  getWellnessGame,
  createWellnessGame,
  updateWellnessGame,
  deleteWellnessGame,
  startGameSession,
  completeGameSession,
  getUserProgress,
  getPopularGames,
  getRecommendedGames,
  getAIWellnessActivities,
  getWellnessCategories
} = require('../controllers/wellnessController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/categories', getWellnessCategories);

// Protected routes
router.use(protect);

// Games routes
router.route('/games')
  .get(getWellnessGames)
  .post(authorize('counselor', 'admin'), createWellnessGame);

router.get('/games/popular', getPopularGames);
router.get('/games/recommended', getRecommendedGames);

router.route('/games/:id')
  .get(getWellnessGame)
  .put(authorize('counselor', 'admin'), updateWellnessGame)
  .delete(authorize('counselor', 'admin'), deleteWellnessGame);

// Game sessions
router.post('/games/:id/start', startGameSession);
router.post('/games/:id/complete', completeGameSession);

// User progress
router.get('/progress', getUserProgress);

// AI activities
router.get('/activities', getAIWellnessActivities);

module.exports = router;
