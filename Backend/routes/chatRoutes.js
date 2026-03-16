const express = require('express');
const {
  getGroupMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  reportMessage,
  getMessageHistory
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

// Get messages for a group
router.get('/groups/:groupId/messages', getGroupMessages);

// Send message to group
router.post('/groups/:groupId/messages', sendMessage);

// Get message history (for pagination)
router.get('/groups/:groupId/messages/history', getMessageHistory);

// Edit message
router.put('/messages/:messageId', editMessage);

// Delete message
router.delete('/messages/:messageId', deleteMessage);

// React to message
router.post('/messages/:messageId/react', reactToMessage);

// Report message
router.post('/messages/:messageId/report', reportMessage);

module.exports = router;
