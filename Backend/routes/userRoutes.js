const express = require('express');
const multer = require('multer');
const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  uploadAvatar,
  deleteAccount,
  getUserStats,
  getUsers,
  getUser,
  updateUserRole,
  deactivateUser,
  reactivateUser
} = require('../controllers/userController');
const { protect, authorize, sensitiveOperationLimit } = require('../middleware/auth');

const router = express.Router();

// Multer configuration for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// All routes require authentication
router.use(protect);

// User profile routes
router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.put('/change-password', sensitiveOperationLimit(5), changePassword);
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.delete('/account', sensitiveOperationLimit(3), deleteAccount);
router.get('/stats', getUserStats);

// Admin routes
router.get('/', authorize('admin', 'counselor'), getUsers);
router.get('/:id', authorize('admin', 'counselor'), getUser);
router.put('/:id/role', authorize('admin'), updateUserRole);
router.put('/:id/deactivate', authorize('admin'), deactivateUser);
router.put('/:id/reactivate', authorize('admin'), reactivateUser);

module.exports = router;
