const Message = require('../models/Message');
const Group = require('../models/Group');
const AnonMap = require('../models/AnonMap');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get messages for a group
// @route   GET /api/chat/groups/:groupId/messages
// @access  Private
const getGroupMessages = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  // Check if user is member of the group
  const group = await Group.findById(groupId);
  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  const isMember = group.members.some(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (!isMember && group.settings.isPrivate) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this group'
    });
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const messages = await Message.getGroupMessages(groupId, parseInt(limit), skip);

  // Format messages for frontend
  const formattedMessages = messages.reverse().map(msg => ({
    id: msg._id,
    text: msg.text,
    senderAnonId: msg.senderAnonId,
    timestamp: msg.createdAt,
    timeAgo: msg.timeAgo,
    isAnonymous: msg.isAnonymous,
    messageType: msg.messageType,
    reactions: msg.reactions,
    isEdited: msg.isEdited,
    sender: msg.isAnonymous ? null : {
      id: msg.sender._id,
      name: msg.sender.name,
      avatar: msg.sender.avatar
    }
  }));

  const totalMessages = await Message.countDocuments({ 
    groupId, 
    isDeleted: false 
  });

  res.status(200).json({
    success: true,
    data: formattedMessages,
    pagination: {
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalMessages / parseInt(limit)),
      totalMessages,
      hasMore: skip + messages.length < totalMessages
    }
  });
});

// @desc    Send message to group
// @route   POST /api/chat/groups/:groupId/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const { text, isAnonymous = true, messageType = 'text' } = req.body;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message text is required'
    });
  }

  if (text.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Message too long (max 1000 characters)'
    });
  }

  // Check if user is member of the group
  const group = await Group.findById(groupId);
  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  const isMember = group.members.some(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (!isMember) {
    return res.status(403).json({
      success: false,
      message: 'You are not a member of this group'
    });
  }

  // Generate session ID for anonymous mapping
  const sessionId = req.headers['x-session-id'] || `session_${Date.now()}_${Math.random()}`;

  // Get anonymous name for this user in this group
  let senderAnonId = null;
  if (isAnonymous) {
    senderAnonId = await AnonMap.getAnonName(req.user._id, groupId, sessionId);
  }

  // Create message
  const message = await Message.create({
    groupId,
    sender: req.user._id,
    senderAnonId: senderAnonId || `User${Math.floor(Math.random() * 1000)}`,
    text: text.trim(),
    messageType,
    isAnonymous
  });

  // Update group statistics
  group.statistics.totalMessages = (group.statistics.totalMessages || 0) + 1;
  group.statistics.lastActivity = new Date();
  await group.save();

  // Populate sender info
  await message.populate('sender', 'name avatar');

  // Format response
  const formattedMessage = {
    id: message._id,
    text: message.text,
    senderAnonId: message.senderAnonId,
    timestamp: message.createdAt,
    timeAgo: message.timeAgo,
    isAnonymous: message.isAnonymous,
    messageType: message.messageType,
    reactions: [],
    isEdited: false,
    sender: message.isAnonymous ? null : {
      id: message.sender._id,
      name: message.sender.name,
      avatar: message.sender.avatar
    }
  };

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: formattedMessage
  });
});

// @desc    Get message history with pagination
// @route   GET /api/chat/groups/:groupId/messages/history
// @access  Private
const getMessageHistory = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const { before, limit = 20 } = req.query;

  // Check if user is member of the group
  const group = await Group.findById(groupId);
  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  const isMember = group.members.some(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (!isMember && group.settings.isPrivate) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this group'
    });
  }

  // Build query
  const query = { 
    groupId, 
    isDeleted: false 
  };

  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .populate('sender', 'name avatar');

  // Format messages
  const formattedMessages = messages.reverse().map(msg => ({
    id: msg._id,
    text: msg.text,
    senderAnonId: msg.senderAnonId,
    timestamp: msg.createdAt,
    timeAgo: msg.timeAgo,
    isAnonymous: msg.isAnonymous,
    messageType: msg.messageType,
    reactions: msg.reactions,
    isEdited: msg.isEdited,
    sender: msg.isAnonymous ? null : {
      id: msg.sender._id,
      name: msg.sender.name,
      avatar: msg.sender.avatar
    }
  }));

  res.status(200).json({
    success: true,
    data: formattedMessages,
    hasMore: messages.length === parseInt(limit)
  });
});

// @desc    Edit message
// @route   PUT /api/chat/messages/:messageId
// @access  Private
const editMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { text } = req.body;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message text is required'
    });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Check if user owns the message
  if (message.sender.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'You can only edit your own messages'
    });
  }

  // Check if message is too old to edit (24 hours)
  const hoursSinceCreated = (Date.now() - message.createdAt.getTime()) / (1000 * 60 * 60);
  if (hoursSinceCreated > 24) {
    return res.status(400).json({
      success: false,
      message: 'Messages can only be edited within 24 hours'
    });
  }

  await message.editMessage(text.trim());

  res.status(200).json({
    success: true,
    message: 'Message updated successfully',
    data: {
      id: message._id,
      text: message.text,
      isEdited: message.isEdited,
      editHistory: message.editHistory
    }
  });
});

// @desc    Delete message
// @route   DELETE /api/chat/messages/:messageId
// @access  Private
const deleteMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Check if user owns the message or is group admin
  const group = await Group.findById(message.groupId);
  const member = group.members.find(m => 
    m.user.toString() === req.user._id.toString()
  );

  const isOwner = message.sender.toString() === req.user._id.toString();
  const isGroupAdmin = member && ['admin', 'moderator'].includes(member.role);
  const isSystemAdmin = ['admin', 'counselor'].includes(req.user.role);

  if (!isOwner && !isGroupAdmin && !isSystemAdmin) {
    return res.status(403).json({
      success: false,
      message: 'You can only delete your own messages'
    });
  }

  message.isDeleted = true;
  message.deletedAt = new Date();
  await message.save();

  res.status(200).json({
    success: true,
    message: 'Message deleted successfully'
  });
});

// @desc    React to message
// @route   POST /api/chat/messages/:messageId/react
// @access  Private
const reactToMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { emoji } = req.body;

  if (!emoji) {
    return res.status(400).json({
      success: false,
      message: 'Emoji is required'
    });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Check if user is member of the group
  const group = await Group.findById(message.groupId);
  const isMember = group.members.some(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (!isMember) {
    return res.status(403).json({
      success: false,
      message: 'You are not a member of this group'
    });
  }

  await message.addReaction(req.user._id, emoji);

  res.status(200).json({
    success: true,
    message: 'Reaction updated successfully',
    data: {
      messageId: message._id,
      reactions: message.reactions
    }
  });
});

// @desc    Report message
// @route   POST /api/chat/messages/:messageId/report
// @access  Private
const reportMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({
      success: false,
      message: 'Report reason is required'
    });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  await message.reportMessage(req.user._id, reason);

  res.status(200).json({
    success: true,
    message: 'Message reported successfully. Moderators will review it.'
  });
});

module.exports = {
  getGroupMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  reportMessage,
  getMessageHistory
};
