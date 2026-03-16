const express = require('express');
const {
  getDashboardAnalytics,
  getEngagementMetrics,
  exportAnalytics
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication and counselor/admin role
router.use(protect);
router.use(authorize('counselor', 'admin'));

router.get('/dashboard', getDashboardAnalytics);
router.get('/engagement', getEngagementMetrics);
router.get('/export', authorize('admin'), exportAnalytics);

module.exports = router;
