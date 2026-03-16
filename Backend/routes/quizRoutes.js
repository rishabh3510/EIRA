const express = require('express');
const {
  getQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
  getQuizResults,
  getQuizResult,
  shareQuizResult,
  getQuizCategories
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/categories', getQuizCategories);

// Protected routes
router.use(protect);

router.route('/')
  .get(getQuizzes)
  .post(authorize('counselor', 'admin'), createQuiz);

router.route('/:id')
  .get(getQuiz)
  .put(authorize('counselor', 'admin'), updateQuiz)
  .delete(authorize('counselor', 'admin'), deleteQuiz);

router.post('/:id/submit', submitQuiz);

// Quiz results
router.get('/results', getQuizResults);
router.get('/results/:id', getQuizResult);
router.put('/results/:id/share', shareQuizResult);

module.exports = router;
