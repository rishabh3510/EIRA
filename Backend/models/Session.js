const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Allow guest bookings
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Phone number cannot be more than 20 characters']
  },
  sessionType: {
    type: String,
    required: [true, 'Session type is required'],
    enum: ['Therapy', 'Consultation', 'Follow-up', 'Counseling', 'Peer Group'],
    default: 'Therapy'
  },
  date: {
    type: String,
    required: [true, 'Date is required'],
    validate: {
      validator: function(v) {
        // Validate date format YYYY-MM-DD
        return /^\d{4}-\d{2}-\d{2}$/.test(v);
      },
      message: 'Date must be in YYYY-MM-DD format'
    }
  },
  time: {
    type: String,
    required: [true, 'Time is required'],
    validate: {
      validator: function(v) {
        // Validate time format HH:MM
        return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
      },
      message: 'Time must be in HH:MM format'
    }
  },
  mode: {
    type: String,
    enum: ['online', 'offline', 'video-call', 'in-person'],
    default: 'online'
  },
  message: {
    type: String,
    trim: true,
    maxlength: [1000, 'Message cannot be more than 1000 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rescheduled'],
    default: 'pending'
  },
  selectedDoctor: {
    type: String,
    trim: true,
    maxlength: [100, 'Doctor name cannot be more than 100 characters']
  },
  // Additional booking details
  bookingReference: {
    type: String,
    unique: true
  },
  // Administrative fields
  adminNotes: {
    type: String,
    maxlength: [2000, 'Admin notes cannot be more than 2000 characters']
  },
  confirmedAt: Date,
  completedAt: Date,
  cancelledAt: Date,
  cancellationReason: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted date and time
sessionSchema.virtual('formattedDateTime').get(function() {
  return `${this.date} at ${this.time}`;
});

// Virtual for session duration (default 1 hour)
sessionSchema.virtual('duration').get(function() {
  return 60; // minutes
});

// Index for better query performance
sessionSchema.index({ email: 1 });
sessionSchema.index({ date: 1, time: 1 });
sessionSchema.index({ status: 1 });
sessionSchema.index({ userId: 1 });
sessionSchema.index({ createdAt: -1 });

// Pre-save middleware to generate booking reference
sessionSchema.pre('save', function(next) {
  if (this.isNew && !this.bookingReference) {
    // Generate unique booking reference
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    this.bookingReference = `SB-${timestamp}-${randomStr}`.toUpperCase();
  }
  next();
});

// Pre-save middleware to validate future date
sessionSchema.pre('save', function(next) {
  if (this.isModified('date') || this.isModified('time') || this.isNew) {
    const sessionDateTime = new Date(`${this.date}T${this.time}:00`);
    const now = new Date();
    
    if (sessionDateTime <= now) {
      const error = new Error('Session must be scheduled for a future date and time');
      error.name = 'ValidationError';
      return next(error);
    }
  }
  next();
});

// Static method to get sessions by user
sessionSchema.statics.getSessionsByUser = function(userId, status = null) {
  const query = { userId };
  if (status) query.status = status;
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .populate('userId', 'name email');
};

// Static method to get sessions by email (for guest bookings)
sessionSchema.statics.getSessionsByEmail = function(email, status = null) {
  const query = { email: email.toLowerCase() };
  if (status) query.status = status;
  
  return this.find(query).sort({ createdAt: -1 });
};

// Static method to get upcoming sessions
sessionSchema.statics.getUpcomingSessions = function(limit = 10) {
  const today = new Date().toISOString().split('T')[0];
  
  return this.find({
    date: { $gte: today },
    status: { $in: ['pending', 'confirmed'] }
  })
  .sort({ date: 1, time: 1 })
  .limit(limit)
  .populate('userId', 'name email');
};

// Method to confirm session
sessionSchema.methods.confirm = function() {
  this.status = 'confirmed';
  this.confirmedAt = new Date();
  return this.save();
};

// Method to complete session
sessionSchema.methods.complete = function() {
  this.status = 'completed';
  this.completedAt = new Date();
  return this.save();
};

// Method to cancel session
sessionSchema.methods.cancel = function(reason = '') {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancellationReason = reason;
  return this.save();
};

// Method to reschedule session
sessionSchema.methods.reschedule = function(newDate, newTime) {
  this.date = newDate;
  this.time = newTime;
  this.status = 'rescheduled';
  return this.save();
};

module.exports = mongoose.model('Session', sessionSchema);
