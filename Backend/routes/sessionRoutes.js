const express = require('express');
const {
  bookSession,
  getAllSessions,
  getUserSessions,
  getMySessions,
  getSessionsByEmail,
  getSession,
  updateSessionStatus,
  rescheduleSession,
  cancelSession,
  getUpcomingSessions,
  getSessionStats
} = require('../controllers/sessionController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes (no authentication required)
router.post('/book', bookSession); // Allow guest bookings
router.get('/email/:email', getSessionsByEmail); // Allow checking sessions by email

// Protected routes (authentication required)
router.use(protect); // All routes below require authentication

// User routes
router.get('/my-sessions', getMySessions); // Get current user's sessions
router.get('/:id', getSession); // Get single session by ID
router.patch('/reschedule/:id', rescheduleSession); // Reschedule session
router.delete('/:id', cancelSession); // Cancel session

// Admin routes
router.get('/all', authorize('admin'), getAllSessions); // Get all sessions (admin only)
router.get('/user/:id', getUserSessions); // Get sessions for specific user
router.patch('/update/:id', authorize('admin'), updateSessionStatus); // Update session status (admin only)
router.get('/upcoming', authorize('admin'), getUpcomingSessions); // Get upcoming sessions (admin only)
router.get('/stats', authorize('admin'), getSessionStats); // Get session statistics (admin only)

module.exports = router;
