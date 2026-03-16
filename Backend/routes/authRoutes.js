const express = require('express');
const {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification
} = require('../controllers/authController');
const { protect, sensitiveOperationLimit } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/register', sensitiveOperationLimit(5), register);
router.post('/login', sensitiveOperationLimit(10), login);
router.post('/forgot-password', sensitiveOperationLimit(3), forgotPassword);
router.put('/reset-password/:resettoken', sensitiveOperationLimit(3), resetPassword);
router.get('/verify-email/:token', verifyEmail);

// Protected routes
router.use(protect); // All routes below require authentication

router.post('/logout', logout);
router.get('/me', getMe);
router.post('/resend-verification', sensitiveOperationLimit(3), resendVerification);

module.exports = router;
