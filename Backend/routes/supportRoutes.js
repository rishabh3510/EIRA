const express = require('express');
const {
  createSupportTicket,
  getSupportTickets,
  getSupportTicket,
  addTicketMessage,
  updateTicketStatus,
  assignTicket,
  resolveTicket,
  submitSOSAlert,
  getTicketStats,
  getSupportCategories
} = require('../controllers/supportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/categories', getSupportCategories);

// Protected routes
router.use(protect);

// SOS alert
router.post('/sos', submitSOSAlert);

// Support tickets
router.route('/tickets')
  .get(getSupportTickets)
  .post(createSupportTicket);

router.route('/tickets/:id')
  .get(getSupportTicket);

router.post('/tickets/:id/messages', addTicketMessage);

// Staff only routes
router.put('/tickets/:id/status', authorize('counselor', 'admin'), updateTicketStatus);
router.put('/tickets/:id/assign', authorize('counselor', 'admin'), assignTicket);
router.put('/tickets/:id/resolve', authorize('counselor', 'admin'), resolveTicket);
router.get('/stats', authorize('counselor', 'admin'), getTicketStats);

module.exports = router;
