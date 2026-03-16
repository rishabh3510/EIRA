const SupportTicket = require('../models/SupportTicket');
const { asyncHandler } = require('../middleware/errorHandler');
const { sendEmergencyAlert } = require('../utils/email');

// @desc    Create support ticket
// @route   POST /api/support/tickets
// @access  Private
const createSupportTicket = asyncHandler(async (req, res) => {
  const {
    subject,
    description,
    category,
    priority = 'medium',
    tags = [],
    metadata = {}
  } = req.body;

  if (!subject || !description || !category) {
    return res.status(400).json({
      success: false,
      message: 'Subject, description, and category are required'
    });
  }

  const ticket = await SupportTicket.create({
    user: req.user._id,
    subject: subject.trim(),
    description: description.trim(),
    category,
    priority,
    tags,
    metadata: {
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip,
      ...metadata
    },
    messages: [{
      sender: req.user._id,
      content: description.trim(),
      createdAt: new Date()
    }]
  });

  await ticket.populate('user', 'name email');

  res.status(201).json({
    success: true,
    message: 'Support ticket created successfully',
    data: ticket
  });
});

// @desc    Get support tickets
// @route   GET /api/support/tickets
// @access  Private
const getSupportTickets = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    priority,
    category,
    search
  } = req.query;

  // Build query based on user role
  let query = {};
  
  if (req.user.role === 'user') {
    query.user = req.user._id;
  } else if (['counselor', 'admin'].includes(req.user.role)) {
    // Staff can see all tickets or assigned tickets
    if (req.query.assigned === 'me') {
      query.assignedTo = req.user._id;
    }
  }

  // Apply filters
  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (category) query.category = category;

  // Search in subject and description
  if (search) {
    query.$or = [
      { subject: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { lastActivity: -1 }
  };

  const tickets = await SupportTicket.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('user', 'name email avatar')
    .populate('assignedTo', 'name email')
    .select('-messages'); // Exclude messages for list view

  const total = await SupportTicket.countDocuments(query);

  res.status(200).json({
    success: true,
    count: tickets.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: tickets
  });
});

// @desc    Get single support ticket
// @route   GET /api/support/tickets/:id
// @access  Private
const getSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id)
    .populate('user', 'name email avatar')
    .populate('assignedTo', 'name email')
    .populate('messages.sender', 'name avatar role');

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: 'Support ticket not found'
    });
  }

  // Check access permissions
  const hasAccess = 
    ticket.user._id.toString() === req.user._id.toString() ||
    ['counselor', 'admin'].includes(req.user.role);

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  res.status(200).json({
    success: true,
    data: ticket
  });
});

// @desc    Add message to ticket
// @route   POST /api/support/tickets/:id/messages
// @access  Private
const addTicketMessage = asyncHandler(async (req, res) => {
  const { content, isInternal = false } = req.body;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message content is required'
    });
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: 'Support ticket not found'
    });
  }

  // Check access permissions
  const hasAccess = 
    ticket.user._id.toString() === req.user._id.toString() ||
    ['counselor', 'admin'].includes(req.user.role);

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Only staff can send internal messages
  const messageIsInternal = isInternal && ['counselor', 'admin'].includes(req.user.role);

  const messageData = {
    sender: req.user._id,
    content: content.trim(),
    isInternal: messageIsInternal
  };

  await ticket.addMessage(messageData);
  await ticket.populate('messages.sender', 'name avatar role');

  res.status(201).json({
    success: true,
    message: 'Message added successfully',
    data: ticket
  });
});

// @desc    Update ticket status
// @route   PUT /api/support/tickets/:id/status
// @access  Private (staff only)
const updateTicketStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({
      success: false,
      message: 'Status is required'
    });
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: 'Support ticket not found'
    });
  }

  ticket.status = status;
  ticket.lastActivity = new Date();

  await ticket.save();

  res.status(200).json({
    success: true,
    message: 'Ticket status updated successfully',
    data: ticket
  });
});

// @desc    Assign ticket
// @route   PUT /api/support/tickets/:id/assign
// @access  Private (staff only)
const assignTicket = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: 'Support ticket not found'
    });
  }

  await ticket.assignTo(assignedTo);
  await ticket.populate('assignedTo', 'name email');

  res.status(200).json({
    success: true,
    message: 'Ticket assigned successfully',
    data: ticket
  });
});

// @desc    Resolve ticket
// @route   PUT /api/support/tickets/:id/resolve
// @access  Private (staff only)
const resolveTicket = asyncHandler(async (req, res) => {
  const { resolution } = req.body;

  if (!resolution) {
    return res.status(400).json({
      success: false,
      message: 'Resolution summary is required'
    });
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: 'Support ticket not found'
    });
  }

  await ticket.resolve(resolution, req.user._id);

  res.status(200).json({
    success: true,
    message: 'Ticket resolved successfully',
    data: ticket
  });
});

// @desc    Submit SOS alert
// @route   POST /api/support/sos
// @access  Private
const submitSOSAlert = asyncHandler(async (req, res) => {
  const { message, location, severity = 'high' } = req.body;

  // Create urgent support ticket for SOS
  const sosTicket = await SupportTicket.create({
    user: req.user._id,
    subject: '🚨 SOS ALERT - Immediate Assistance Required',
    description: message || 'Emergency assistance requested through SOS system',
    category: 'mental-health-concern',
    priority: 'urgent',
    isUrgent: true,
    tags: ['SOS', 'emergency', 'immediate-response'],
    metadata: {
      sosAlert: true,
      location: location || 'Not provided',
      severity,
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip,
      timestamp: new Date()
    },
    messages: [{
      sender: req.user._id,
      content: `SOS ALERT: ${message || 'Emergency assistance requested'}`,
      createdAt: new Date()
    }]
  });

  // Send emergency alert to counselors
  try {
    const emergencyEmail = process.env.EMERGENCY_EMAIL;
    if (emergencyEmail) {
      await sendEmergencyAlert(
        emergencyEmail,
        req.user.name,
        req.user.email,
        `SOS Alert - ${message || 'Emergency assistance requested'}`
      );
    }
  } catch (emailError) {
    console.error('Failed to send emergency email:', emailError);
  }

  await sosTicket.populate('user', 'name email phone emergencyContact');

  res.status(201).json({
    success: true,
    message: 'SOS alert submitted successfully. Help is on the way.',
    data: {
      ticketId: sosTicket._id,
      ticketNumber: sosTicket.ticketNumber,
      emergencyContacts: {
        phone: process.env.EMERGENCY_PHONE || '911',
        email: process.env.EMERGENCY_EMAIL
      }
    }
  });
});

// @desc    Get ticket statistics
// @route   GET /api/support/stats
// @access  Private (staff only)
const getTicketStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateRange = {};
  if (startDate) dateRange.start = startDate;
  if (endDate) dateRange.end = endDate;

  const [stats, overdueTickets] = await Promise.all([
    SupportTicket.getTicketStats(dateRange),
    SupportTicket.getOverdueTickets()
  ]);

  res.status(200).json({
    success: true,
    data: {
      statistics: stats[0] || {
        totalTickets: 0,
        openTickets: 0,
        inProgressTickets: 0,
        resolvedTickets: 0,
        closedTickets: 0,
        urgentTickets: 0,
        averageResolutionTime: 0
      },
      overdueCount: overdueTickets.length,
      overdueTickets: overdueTickets.slice(0, 10) // Show first 10 overdue tickets
    }
  });
});

// @desc    Get support categories
// @route   GET /api/support/categories
// @access  Public
const getSupportCategories = asyncHandler(async (req, res) => {
  const categories = [
    {
      value: 'technical-issue',
      label: 'Technical Issue',
      description: 'Problems with app functionality or bugs'
    },
    {
      value: 'account-problem',
      label: 'Account Problem',
      description: 'Login, password, or account-related issues'
    },
    {
      value: 'mental-health-concern',
      label: 'Mental Health Concern',
      description: 'Need to speak with a counselor or mental health support'
    },
    {
      value: 'privacy-concern',
      label: 'Privacy Concern',
      description: 'Questions about data privacy and security'
    },
    {
      value: 'feature-request',
      label: 'Feature Request',
      description: 'Suggestions for new features or improvements'
    },
    {
      value: 'bug-report',
      label: 'Bug Report',
      description: 'Report a bug or unexpected behavior'
    },
    {
      value: 'general-inquiry',
      label: 'General Inquiry',
      description: 'General questions about EIRA'
    },
    {
      value: 'other',
      label: 'Other',
      description: 'Other issues not covered above'
    }
  ];

  res.status(200).json({
    success: true,
    data: categories
  });
});

module.exports = {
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
};
