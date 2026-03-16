const express = require('express');
const {
  getGroups,
  getGroup,
  createGroup,
  updateGroup,
  joinGroup,
  leaveGroup,
  getUserGroups,
  getGroupCategories,
  sendGroupMessage,
  getGroupMessages
} = require('../controllers/groupController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/categories', getGroupCategories);

// Protected routes
router.use(protect);

router.route('/')
  .get(getGroups)
  .post(createGroup);

router.get('/my-groups', getUserGroups);

router.route('/:id')
  .get(getGroup)
  .put(updateGroup);

router.post('/:id/join', joinGroup);
router.post('/:id/leave', leaveGroup);

// Message routes
router.route('/:id/messages')
  .get(getGroupMessages)
  .post(sendGroupMessage);

module.exports = router;
