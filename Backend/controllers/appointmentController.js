const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { sendAppointmentReminder } = require('../utils/email');

// @desc    Get appointments
// @route   GET /api/appointments
// @access  Private
const getAppointments = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    type,
    startDate,
    endDate,
    sortBy = 'scheduledDate',
    sortOrder = 'asc'
  } = req.query;

  // Build query based on user role
  let query = {};
  
  if (req.user.role === 'user') {
    query.student = req.user._id;
  } else if (req.user.role === 'counselor') {
    query.counselor = req.user._id;
  } else if (req.user.role === 'admin') {
    // Admin can see all appointments
  }

  // Apply filters
  if (status) query.status = status;
  if (type) query.type = type;

  // Date range filter
  if (startDate || endDate) {
    query.scheduledDate = {};
    if (startDate) query.scheduledDate.$gte = new Date(startDate);
    if (endDate) query.scheduledDate.$lte = new Date(endDate);
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
  };

  const appointments = await Appointment.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('student', 'name email avatar phone')
    .populate('counselor', 'name email avatar phone');

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    count: appointments.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: appointments
  });
});

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate('student', 'name email avatar phone emergencyContact')
    .populate('counselor', 'name email avatar phone')
    .populate('attachments.uploadedBy', 'name');

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check access permissions
  const hasAccess = 
    appointment.student._id.toString() === req.user._id.toString() ||
    appointment.counselor._id.toString() === req.user._id.toString() ||
    ['admin'].includes(req.user.role);

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  res.status(200).json({
    success: true,
    data: appointment
  });
});

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private
const createAppointment = asyncHandler(async (req, res) => {
  const {
    counselorId,
    studentId,
    title,
    description,
    scheduledDate,
    duration = 60,
    type,
    mode = 'in-person',
    location,
    meetingLink,
    priority = 'medium',
    studentNotes
  } = req.body;

  // Validation
  if (!title || !scheduledDate || !type) {
    return res.status(400).json({
      success: false,
      message: 'Title, scheduled date, and type are required'
    });
  }

  // Determine student and counselor based on user role
  let student, counselor;

  if (req.user.role === 'user') {
    // Student booking appointment
    student = req.user._id;
    
    if (!counselorId) {
      return res.status(400).json({
        success: false,
        message: 'Counselor selection is required'
      });
    }

    // Verify counselor exists and has correct role
    const counselorUser = await User.findById(counselorId);
    if (!counselorUser || !['counselor', 'admin'].includes(counselorUser.role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid counselor selected'
      });
    }
    counselor = counselorId;

  } else if (req.user.role === 'counselor' || req.user.role === 'admin') {
    // Counselor/Admin creating appointment
    counselor = req.user._id;
    
    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student selection is required'
      });
    }

    // Verify student exists
    const studentUser = await User.findById(studentId);
    if (!studentUser || studentUser.role !== 'user') {
      return res.status(400).json({
        success: false,
        message: 'Invalid student selected'
      });
    }
    student = studentId;
  }

  // Validate appointment date (must be in future)
  const appointmentDate = new Date(scheduledDate);
  if (appointmentDate <= new Date()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment must be scheduled for a future date'
    });
  }

  // Validate meeting link for video calls
  if (mode === 'video-call' && !meetingLink) {
    return res.status(400).json({
      success: false,
      message: 'Meeting link is required for video calls'
    });
  }

  // Create appointment
  const appointmentData = {
    student,
    counselor,
    title: title.trim(),
    description: description?.trim() || '',
    scheduledDate: appointmentDate,
    duration: parseInt(duration),
    type,
    mode,
    location: location?.trim() || '',
    meetingLink: meetingLink?.trim() || '',
    priority,
    status: 'scheduled'
  };

  // Add student notes if provided
  if (studentNotes) {
    appointmentData.notes = {
      student: studentNotes.trim()
    };
  }

  const appointment = await Appointment.create(appointmentData);
  await appointment.populate('student', 'name email avatar');
  await appointment.populate('counselor', 'name email avatar');

  res.status(201).json({
    success: true,
    message: 'Appointment created successfully',
    data: appointment
  });
});

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
const updateAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check permissions
  const canUpdate = 
    appointment.counselor.toString() === req.user._id.toString() ||
    ['admin'].includes(req.user.role);

  if (!canUpdate) {
    return res.status(403).json({
      success: false,
      message: 'Only counselors and admins can update appointments'
    });
  }

  // Prevent updating completed or cancelled appointments
  if (['completed', 'cancelled'].includes(appointment.status)) {
    return res.status(400).json({
      success: false,
      message: 'Cannot update completed or cancelled appointments'
    });
  }

  const {
    title,
    description,
    scheduledDate,
    duration,
    type,
    mode,
    location,
    meetingLink,
    priority,
    status,
    counselorNotes
  } = req.body;

  // Update allowed fields
  if (title) appointment.title = title.trim();
  if (description !== undefined) appointment.description = description.trim();
  if (scheduledDate) {
    const newDate = new Date(scheduledDate);
    if (newDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Appointment must be scheduled for a future date'
      });
    }
    appointment.scheduledDate = newDate;
  }
  if (duration) appointment.duration = parseInt(duration);
  if (type) appointment.type = type;
  if (mode) appointment.mode = mode;
  if (location !== undefined) appointment.location = location.trim();
  if (meetingLink !== undefined) appointment.meetingLink = meetingLink.trim();
  if (priority) appointment.priority = priority;
  if (status) appointment.status = status;

  // Update counselor notes
  if (counselorNotes !== undefined) {
    if (!appointment.notes) appointment.notes = {};
    appointment.notes.counselor = counselorNotes.trim();
  }

  await appointment.save();
  await appointment.populate('student', 'name email avatar');
  await appointment.populate('counselor', 'name email avatar');

  res.status(200).json({
    success: true,
    message: 'Appointment updated successfully',
    data: appointment
  });
});

// @desc    Reschedule appointment
// @route   PUT /api/appointments/:id/reschedule
// @access  Private
const rescheduleAppointment = asyncHandler(async (req, res) => {
  const { newDate, reason } = req.body;

  if (!newDate || !reason) {
    return res.status(400).json({
      success: false,
      message: 'New date and reason are required'
    });
  }

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check permissions
  const canReschedule = 
    appointment.student.toString() === req.user._id.toString() ||
    appointment.counselor.toString() === req.user._id.toString() ||
    ['admin'].includes(req.user.role);

  if (!canReschedule) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Validate new date
  const rescheduleDate = new Date(newDate);
  if (rescheduleDate <= new Date()) {
    return res.status(400).json({
      success: false,
      message: 'New appointment date must be in the future'
    });
  }

  await appointment.reschedule(rescheduleDate, reason, req.user._id);
  await appointment.populate('student', 'name email avatar');
  await appointment.populate('counselor', 'name email avatar');

  res.status(200).json({
    success: true,
    message: 'Appointment rescheduled successfully',
    data: appointment
  });
});

// @desc    Cancel appointment
// @route   PUT /api/appointments/:id/cancel
// @access  Private
const cancelAppointment = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({
      success: false,
      message: 'Cancellation reason is required'
    });
  }

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check permissions
  const canCancel = 
    appointment.student.toString() === req.user._id.toString() ||
    appointment.counselor.toString() === req.user._id.toString() ||
    ['admin'].includes(req.user.role);

  if (!canCancel) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  await appointment.cancel(reason, req.user._id);

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully',
    data: appointment
  });
});

// @desc    Complete appointment
// @route   PUT /api/appointments/:id/complete
// @access  Private (counselor/admin)
const completeAppointment = asyncHandler(async (req, res) => {
  const { effectiveness, notes, followUpRequired } = req.body;

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check permissions
  const canComplete = 
    appointment.counselor.toString() === req.user._id.toString() ||
    ['admin'].includes(req.user.role);

  if (!canComplete) {
    return res.status(403).json({
      success: false,
      message: 'Only counselors can complete appointments'
    });
  }

  const counselorFeedback = {
    effectiveness: effectiveness ? parseInt(effectiveness) : undefined,
    notes: notes?.trim() || '',
    followUpRequired: followUpRequired || false
  };

  await appointment.complete(counselorFeedback);
  await appointment.populate('student', 'name email avatar');
  await appointment.populate('counselor', 'name email avatar');

  res.status(200).json({
    success: true,
    message: 'Appointment marked as completed',
    data: appointment
  });
});

// @desc    Submit student feedback
// @route   PUT /api/appointments/:id/feedback
// @access  Private (student)
const submitStudentFeedback = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  if (!rating) {
    return res.status(400).json({
      success: false,
      message: 'Rating is required'
    });
  }

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Check if user is the student
  if (appointment.student.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only the student can submit feedback'
    });
  }

  // Check if appointment is completed
  if (appointment.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Can only provide feedback for completed appointments'
    });
  }

  // Update feedback
  appointment.feedback.student = {
    rating: parseInt(rating),
    comment: comment?.trim() || '',
    submittedAt: new Date()
  };

  await appointment.save();

  res.status(200).json({
    success: true,
    message: 'Feedback submitted successfully',
    data: appointment
  });
});

// @desc    Get upcoming appointments
// @route   GET /api/appointments/upcoming
// @access  Private
const getUpcomingAppointments = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;

  const role = req.user.role === 'user' ? 'student' : 'counselor';
  const appointments = await Appointment.getUpcomingAppointments(
    req.user._id, 
    role, 
    parseInt(limit)
  );

  res.status(200).json({
    success: true,
    count: appointments.length,
    data: appointments
  });
});

// @desc    Get available time slots
// @route   GET /api/appointments/available-slots
// @access  Private
const getAvailableTimeSlots = asyncHandler(async (req, res) => {
  const { counselorId, date } = req.query;

  if (!counselorId || !date) {
    return res.status(400).json({
      success: false,
      message: 'Counselor ID and date are required'
    });
  }

  const selectedDate = new Date(date);
  const startOfDay = new Date(selectedDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(selectedDate);
  endOfDay.setHours(23, 59, 59, 999);

  // Get existing appointments for the counselor on that date
  const existingAppointments = await Appointment.find({
    counselor: counselorId,
    scheduledDate: {
      $gte: startOfDay,
      $lte: endOfDay
    },
    status: { $in: ['scheduled', 'confirmed', 'in-progress'] }
  }).sort({ scheduledDate: 1 });

  // Generate available time slots (9 AM to 5 PM, 1-hour slots)
  const availableSlots = [];
  const workStart = 9; // 9 AM
  const workEnd = 17; // 5 PM

  for (let hour = workStart; hour < workEnd; hour++) {
    const slotStart = new Date(selectedDate);
    slotStart.setHours(hour, 0, 0, 0);
    
    const slotEnd = new Date(selectedDate);
    slotEnd.setHours(hour + 1, 0, 0, 0);

    // Check if slot conflicts with existing appointments
    const hasConflict = existingAppointments.some(appointment => {
      const appointmentEnd = new Date(appointment.scheduledDate.getTime() + appointment.duration * 60000);
      return (
        (appointment.scheduledDate < slotEnd) &&
        (appointmentEnd > slotStart)
      );
    });

    // Check if slot is in the past
    const isPast = slotStart <= new Date();

    if (!hasConflict && !isPast) {
      availableSlots.push({
        start: slotStart,
        end: slotEnd,
        available: true
      });
    }
  }

  res.status(200).json({
    success: true,
    date: selectedDate,
    availableSlots
  });
});

module.exports = {
  getAppointments,
  getAppointment,
  createAppointment,
  updateAppointment,
  rescheduleAppointment,
  cancelAppointment,
  completeAppointment,
  submitStudentFeedback,
  getUpcomingAppointments,
  getAvailableTimeSlots
};
