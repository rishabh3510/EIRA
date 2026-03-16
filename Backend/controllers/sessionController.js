const Session = require('../models/Session');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Book a new session
// @route   POST /api/session/book
// @access  Public (allows guest bookings)
const bookSession = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    sessionType,
    date,
    time,
    mode,
    message,
    selectedDoctor
  } = req.body;

  // Validation
  if (!name || !email || !sessionType || !date || !time) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, session type, date, and time are required'
    });
  }

  // Validate email format
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address'
    });
  }

  // Validate date format (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return res.status(400).json({
      success: false,
      message: 'Date must be in YYYY-MM-DD format'
    });
  }

  // Validate time format (HH:MM)
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timeRegex.test(time)) {
    return res.status(400).json({
      success: false,
      message: 'Time must be in HH:MM format'
    });
  }

  // Check if the session date/time is in the future
  const sessionDateTime = new Date(`${date}T${time}:00`);
  const now = new Date();
  
  if (sessionDateTime <= now) {
    return res.status(400).json({
      success: false,
      message: 'Session must be scheduled for a future date and time'
    });
  }

  // Check for existing session at the same time (optional conflict check)
  const existingSession = await Session.findOne({
    date,
    time,
    status: { $in: ['pending', 'confirmed'] }
  });

  if (existingSession) {
    return res.status(400).json({
      success: false,
      message: 'This time slot is already booked. Please choose a different time.'
    });
  }

  // Get userId if user is authenticated
  let userId = null;
  if (req.user) {
    userId = req.user._id;
  }

  // Create session booking
  const sessionData = {
    userId,
    name: name.trim(),
    email: email.toLowerCase().trim(),
    phone: phone?.trim() || '',
    sessionType,
    date,
    time,
    mode: mode || 'online',
    message: message?.trim() || '',
    selectedDoctor: selectedDoctor?.trim() || '',
    status: 'pending'
  };

  const session = await Session.create(sessionData);

  // Populate userId if it exists
  if (userId) {
    await session.populate('userId', 'name email');
  }

  res.status(201).json({
    success: true,
    message: 'Session booked successfully',
    session: {
      id: session._id,
      bookingReference: session.bookingReference,
      name: session.name,
      email: session.email,
      sessionType: session.sessionType,
      date: session.date,
      time: session.time,
      mode: session.mode,
      status: session.status,
      createdAt: session.createdAt
    }
  });
});

// @desc    Get all sessions (admin only)
// @route   GET /api/session/all
// @access  Private (admin)
const getAllSessions = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    sessionType,
    startDate,
    endDate,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  let query = {};

  // Apply filters
  if (status) query.status = status;
  if (sessionType) query.sessionType = sessionType;

  // Date range filter
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = startDate;
    if (endDate) query.date.$lte = endDate;
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
  };

  const sessions = await Session.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('userId', 'name email avatar');

  const total = await Session.countDocuments(query);

  res.status(200).json({
    success: true,
    count: sessions.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: sessions
  });
});

// @desc    Get sessions for a specific user
// @route   GET /api/session/user/:id
// @access  Private
const getUserSessions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.query;

  // Check if user exists
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check permissions (user can only see their own sessions, admin can see all)
  if (req.user._id.toString() !== id && !['admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const sessions = await Session.getSessionsByUser(id, status);

  res.status(200).json({
    success: true,
    count: sessions.length,
    data: sessions
  });
});

// @desc    Get current user's sessions
// @route   GET /api/session/my-sessions
// @access  Private
const getMySessions = asyncHandler(async (req, res) => {
  const { status } = req.query;
  
  const sessions = await Session.getSessionsByUser(req.user._id, status);

  res.status(200).json({
    success: true,
    count: sessions.length,
    data: sessions
  });
});

// @desc    Get sessions by email (for guest bookings)
// @route   GET /api/session/email/:email
// @access  Public
const getSessionsByEmail = asyncHandler(async (req, res) => {
  const { email } = req.params;
  const { status } = req.query;

  // Validate email format
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address'
    });
  }

  const sessions = await Session.getSessionsByEmail(email, status);

  res.status(200).json({
    success: true,
    count: sessions.length,
    data: sessions
  });
});

// @desc    Get single session by ID
// @route   GET /api/session/:id
// @access  Private
const getSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id)
    .populate('userId', 'name email avatar phone');

  if (!session) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  // Check access permissions
  const hasAccess = 
    (session.userId && session.userId._id.toString() === req.user._id.toString()) ||
    ['admin'].includes(req.user.role);

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  res.status(200).json({
    success: true,
    data: session
  });
});

// @desc    Update session status
// @route   PATCH /api/session/update/:id
// @access  Private (admin only)
const updateSessionStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;

  if (!status) {
    return res.status(400).json({
      success: false,
      message: 'Status is required'
    });
  }

  const session = await Session.findById(req.params.id);

  if (!session) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  // Update status using model methods
  switch (status) {
    case 'confirmed':
      await session.confirm();
      break;
    case 'completed':
      await session.complete();
      break;
    case 'cancelled':
      await session.cancel(adminNotes || 'Cancelled by admin');
      break;
    default:
      session.status = status;
      await session.save();
  }

  // Update admin notes if provided
  if (adminNotes) {
    session.adminNotes = adminNotes;
    await session.save();
  }

  await session.populate('userId', 'name email avatar');

  res.status(200).json({
    success: true,
    message: `Session ${status} successfully`,
    data: session
  });
});

// @desc    Reschedule session
// @route   PATCH /api/session/reschedule/:id
// @access  Private
const rescheduleSession = asyncHandler(async (req, res) => {
  const { newDate, newTime, reason } = req.body;

  if (!newDate || !newTime) {
    return res.status(400).json({
      success: false,
      message: 'New date and time are required'
    });
  }

  const session = await Session.findById(req.params.id);

  if (!session) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  // Check permissions
  const canReschedule = 
    (session.userId && session.userId.toString() === req.user._id.toString()) ||
    ['admin'].includes(req.user.role);

  if (!canReschedule) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Validate new date/time is in future
  const newDateTime = new Date(`${newDate}T${newTime}:00`);
  if (newDateTime <= new Date()) {
    return res.status(400).json({
      success: false,
      message: 'New session date and time must be in the future'
    });
  }

  await session.reschedule(newDate, newTime);
  await session.populate('userId', 'name email avatar');

  res.status(200).json({
    success: true,
    message: 'Session rescheduled successfully',
    data: session
  });
});

// @desc    Cancel session
// @route   DELETE /api/session/:id
// @access  Private
const cancelSession = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  // Check permissions
  const canCancel = 
    (session.userId && session.userId.toString() === req.user._id.toString()) ||
    ['admin'].includes(req.user.role);

  if (!canCancel) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  await session.cancel(reason || 'Cancelled by user');

  res.status(200).json({
    success: true,
    message: 'Session cancelled successfully',
    data: session
  });
});

// @desc    Get upcoming sessions
// @route   GET /api/session/upcoming
// @access  Private (admin only)
const getUpcomingSessions = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const sessions = await Session.getUpcomingSessions(parseInt(limit));

  res.status(200).json({
    success: true,
    count: sessions.length,
    data: sessions
  });
});

// @desc    Get session statistics
// @route   GET /api/session/stats
// @access  Private (admin only)
const getSessionStats = asyncHandler(async (req, res) => {
  const stats = await Promise.all([
    Session.countDocuments({ status: 'pending' }),
    Session.countDocuments({ status: 'confirmed' }),
    Session.countDocuments({ status: 'completed' }),
    Session.countDocuments({ status: 'cancelled' }),
    Session.countDocuments()
  ]);

  const [pending, confirmed, completed, cancelled, total] = stats;

  res.status(200).json({
    success: true,
    data: {
      total,
      pending,
      confirmed,
      completed,
      cancelled,
      active: pending + confirmed
    }
  });
});

module.exports = {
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
};
