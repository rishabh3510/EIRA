const Group = require('../models/Group');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all groups
// @route   GET /api/groups
// @access  Private
const getGroups = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    search,
    sortBy = 'statistics.lastActivity',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  const query = { isActive: true };

  // Filter by category
  if (category) {
    query.category = category;
  }

  // Search in name and description
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  // Only show public groups or groups user is member of
  query.$or = [
    { 'settings.isPrivate': false },
    { 'members.user': req.user._id }
  ];

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
  };

  const groups = await Group.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('creator', 'name avatar')
    .populate('members.user', 'name avatar')
    .select('-messages'); // Exclude messages for performance

  const total = await Group.countDocuments(query);

  res.status(200).json({
    success: true,
    count: groups.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: groups
  });
});

// @desc    Get single group
// @route   GET /api/groups/:id
// @access  Private
const getGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id)
    .populate('creator', 'name avatar')
    .populate('members.user', 'name avatar')
    .populate('messages.user', 'name avatar');

  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  // Check if user has access to this group
  const isMember = group.members.some(member => 
    member.user._id.toString() === req.user._id.toString() && member.isActive
  );
  
  const isPublic = !group.settings.isPrivate;
  const isModerator = ['counselor', 'admin'].includes(req.user.role);

  if (!isMember && !isPublic && !isModerator) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this private group'
    });
  }

  // Update last seen for member
  if (isMember) {
    const memberIndex = group.members.findIndex(member => 
      member.user._id.toString() === req.user._id.toString()
    );
    if (memberIndex > -1) {
      group.members[memberIndex].lastSeen = new Date();
      await group.save();
    }
  }

  res.status(200).json({
    success: true,
    data: group
  });
});

// @desc    Create new group
// @route   POST /api/groups
// @access  Private
const createGroup = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    category,
    isPrivate = false,
    requireApproval = false,
    maxMembers = 100,
    rules = []
  } = req.body;

  // Validation
  if (!name || !category) {
    return res.status(400).json({
      success: false,
      message: 'Group name and category are required'
    });
  }

  const validCategories = ['anxiety', 'depression', 'stress', 'relationships', 'academic', 'general', 'crisis-support', 'peer-support'];
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid category'
    });
  }

  // Create group
  const group = await Group.create({
    name: name.trim(),
    description: description?.trim() || '',
    category,
    creator: req.user._id,
    members: [{
      user: req.user._id,
      role: 'admin',
      joinedAt: new Date()
    }],
    settings: {
      isPrivate,
      requireApproval,
      maxMembers: Math.min(maxMembers, 500),
      allowAnonymous: true,
      allowFileSharing: true,
      moderationLevel: 'medium'
    },
    rules: rules.map(rule => ({
      title: rule.title?.trim(),
      description: rule.description?.trim()
    }))
  });

  await group.populate('creator', 'name avatar');
  await group.populate('members.user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: group
  });
});

// @desc    Update group
// @route   PUT /api/groups/:id
// @access  Private
const updateGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);

  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  // Check if user is creator or moderator
  const member = group.members.find(member => 
    member.user.toString() === req.user._id.toString()
  );

  const isCreator = group.creator.toString() === req.user._id.toString();
  const isModerator = member && ['admin', 'moderator'].includes(member.role);
  const isSystemModerator = ['counselor', 'admin'].includes(req.user.role);

  if (!isCreator && !isModerator && !isSystemModerator) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only group admins can update the group.'
    });
  }

  const {
    name,
    description,
    settings,
    rules
  } = req.body;

  // Update fields
  if (name) group.name = name.trim();
  if (description !== undefined) group.description = description.trim();
  if (settings) {
    group.settings = { ...group.settings, ...settings };
  }
  if (rules) {
    group.rules = rules.map(rule => ({
      title: rule.title?.trim(),
      description: rule.description?.trim()
    }));
  }

  await group.save();
  await group.populate('creator', 'name avatar');
  await group.populate('members.user', 'name avatar');

  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: group
  });
});

// @desc    Join group
// @route   POST /api/groups/:id/join
// @access  Private
const joinGroup = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const group = await Group.findById(req.params.id);

  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  if (!group.isActive) {
    return res.status(400).json({
      success: false,
      message: 'This group is no longer active'
    });
  }

  // Check if already a member
  const existingMember = group.members.find(member => 
    member.user.toString() === req.user._id.toString()
  );

  if (existingMember && existingMember.isActive) {
    return res.status(400).json({
      success: false,
      message: 'You are already a member of this group'
    });
  }

  // Check member limit
  const activeMemberCount = group.members.filter(member => member.isActive).length;
  if (activeMemberCount >= group.settings.maxMembers) {
    return res.status(400).json({
      success: false,
      message: 'Group has reached maximum member capacity'
    });
  }

  // Handle approval requirement
  if (group.settings.requireApproval) {
    // Check if already has pending request
    const existingRequest = group.pendingRequests.find(request => 
      request.user.toString() === req.user._id.toString()
    );

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending request for this group'
      });
    }

    // Add to pending requests
    group.pendingRequests.push({
      user: req.user._id,
      message: message || '',
      requestedAt: new Date()
    });

    await group.save();

    return res.status(200).json({
      success: true,
      message: 'Join request submitted. Waiting for approval from group moderators.'
    });
  }

  // Join directly
  if (existingMember) {
    existingMember.isActive = true;
    existingMember.joinedAt = new Date();
  } else {
    group.members.push({
      user: req.user._id,
      role: 'member',
      joinedAt: new Date()
    });
  }

  group.updateStatistics();
  await group.save();

  res.status(200).json({
    success: true,
    message: 'Successfully joined the group'
  });
});

// @desc    Leave group
// @route   POST /api/groups/:id/leave
// @access  Private
const leaveGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);

  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  const memberIndex = group.members.findIndex(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (memberIndex === -1) {
    return res.status(400).json({
      success: false,
      message: 'You are not a member of this group'
    });
  }

  // Check if user is the creator
  if (group.creator.toString() === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Group creator cannot leave. Transfer ownership or delete the group instead.'
    });
  }

  // Remove member
  group.members[memberIndex].isActive = false;
  group.updateStatistics();
  await group.save();

  res.status(200).json({
    success: true,
    message: 'Successfully left the group'
  });
});

// @desc    Get user's groups
// @route   GET /api/groups/my-groups
// @access  Private
const getUserGroups = asyncHandler(async (req, res) => {
  const groups = await Group.getUserGroups(req.user._id);

  res.status(200).json({
    success: true,
    count: groups.length,
    data: groups
  });
});

// @desc    Get group categories
// @route   GET /api/groups/categories
// @access  Public
const getGroupCategories = asyncHandler(async (req, res) => {
  const categories = [
    {
      value: 'anxiety',
      label: 'Anxiety Support',
      description: 'Support for anxiety-related concerns'
    },
    {
      value: 'depression',
      label: 'Depression Support',
      description: 'Support for depression and mood disorders'
    },
    {
      value: 'stress',
      label: 'Stress Management',
      description: 'Techniques and support for stress management'
    },
    {
      value: 'relationships',
      label: 'Relationships',
      description: 'Support for relationship and social issues'
    },
    {
      value: 'academic',
      label: 'Academic Support',
      description: 'Academic stress and study-related support'
    },
    {
      value: 'general',
      label: 'General Support',
      description: 'General mental health and wellness discussions'
    },
    {
      value: 'crisis-support',
      label: 'Crisis Support',
      description: 'Immediate support for crisis situations'
    },
    {
      value: 'peer-support',
      label: 'Peer Support',
      description: 'Peer-to-peer support and encouragement'
    }
  ];

  res.status(200).json({
    success: true,
    data: categories
  });
});

// @desc    Send message to group
// @route   POST /api/groups/:id/messages
// @access  Private
const sendGroupMessage = asyncHandler(async (req, res) => {
  const { content, isAnonymous = true, messageType = 'text' } = req.body;
  const groupId = req.params.id;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message content is required'
    });
  }

  if (content.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Message too long (max 1000 characters)'
    });
  }

  const group = await Group.findById(groupId);
  
  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  // Check if user is a member
  const isMember = group.members.some(member => 
    member.user.toString() === req.user._id.toString() && member.isActive
  );

  if (!isMember) {
    return res.status(403).json({
      success: false,
      message: 'You are not a member of this group'
    });
  }

  const Message = require('../models/Message');
  const AnonMap = require('../models/AnonMap');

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
    text: content.trim(),
    messageType,
    isAnonymous
  });

  // Update group statistics
  group.statistics.totalMessages = (group.statistics.totalMessages || 0) + 1;
  group.statistics.lastActivity = new Date();
  await group.save();

  // Populate sender info
  await message.populate('sender', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: {
      id: message._id,
      text: message.text,
      senderAnonId: message.senderAnonId,
      isAnonymous: message.isAnonymous,
      messageType: message.messageType,
      timestamp: message.createdAt,
      reactions: []
    }
  });
});

// @desc    Get group messages
// @route   GET /api/groups/:id/messages
// @access  Private
const getGroupMessages = asyncHandler(async (req, res) => {
  const groupId = req.params.id;
  const { page = 1, limit = 50 } = req.query;

  const group = await Group.findById(groupId);
  
  if (!group) {
    return res.status(404).json({
      success: false,
      message: 'Group not found'
    });
  }

  // Check if user has access to this group
  const isMember = group.members.some(member => 
    member.user._id.toString() === req.user._id.toString() && member.isActive
  );
  
  const isPublic = !group.settings.isPrivate;
  const isModerator = ['counselor', 'admin'].includes(req.user.role);

  if (!isMember && !isPublic && !isModerator) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this private group'
    });
  }

  const Message = require('../models/Message');

  const messages = await Message.getGroupMessages(
    groupId, 
    parseInt(limit), 
    (parseInt(page) - 1) * parseInt(limit)
  );

  const formattedMessages = messages.reverse().map(msg => ({
    id: msg._id,
    text: msg.text,
    senderAnonId: msg.senderAnonId,
    user: msg.isAnonymous ? null : {
      id: msg.sender._id,
      name: msg.sender.name,
      avatar: msg.sender.avatar
    },
    isAnonymous: msg.isAnonymous,
    timestamp: msg.createdAt,
    messageType: msg.messageType,
    reactions: msg.reactions,
    isEdited: msg.isEdited
  }));

  res.status(200).json({
    success: true,
    count: formattedMessages.length,
    data: formattedMessages
  });
});

module.exports = {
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
};
