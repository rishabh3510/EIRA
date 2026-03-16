const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  counselor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Appointment title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  scheduledDate: {
    type: Date,
    required: [true, 'Appointment date is required']
  },
  duration: {
    type: Number, // in minutes
    required: true,
    default: 60,
    min: 15,
    max: 180
  },
  type: {
    type: String,
    required: true,
    enum: ['initial-consultation', 'follow-up', 'crisis-intervention', 'group-session', 'assessment', 'therapy']
  },
  mode: {
    type: String,
    required: true,
    enum: ['in-person', 'video-call', 'phone-call'],
    default: 'in-person'
  },
  location: {
    type: String,
    maxlength: [200, 'Location cannot be more than 200 characters']
  },
  meetingLink: {
    type: String,
    validate: {
      validator: function(v) {
        if (this.mode === 'video-call' && !v) return false;
        return true;
      },
      message: 'Meeting link is required for video calls'
    }
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show', 'rescheduled'],
    default: 'scheduled'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  notes: {
    student: {
      type: String,
      maxlength: [1000, 'Student notes cannot be more than 1000 characters']
    },
    counselor: {
      type: String,
      maxlength: [2000, 'Counselor notes cannot be more than 2000 characters']
    },
    private: {
      type: String,
      maxlength: [2000, 'Private notes cannot be more than 2000 characters']
    }
  },
  reminders: {
    student: {
      sent24h: {
        type: Boolean,
        default: false
      },
      sent1h: {
        type: Boolean,
        default: false
      }
    },
    counselor: {
      sent24h: {
        type: Boolean,
        default: false
      },
      sent1h: {
        type: Boolean,
        default: false
      }
    }
  },
  feedback: {
    student: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: {
        type: String,
        maxlength: [500, 'Feedback comment cannot be more than 500 characters']
      },
      submittedAt: Date
    },
    counselor: {
      effectiveness: {
        type: Number,
        min: 1,
        max: 5
      },
      notes: {
        type: String,
        maxlength: [1000, 'Counselor feedback cannot be more than 1000 characters']
      },
      followUpRequired: {
        type: Boolean,
        default: false
      },
      submittedAt: Date
    }
  },
  attachments: [{
    name: String,
    url: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  rescheduleHistory: [{
    previousDate: Date,
    newDate: Date,
    reason: String,
    rescheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rescheduledAt: {
      type: Date,
      default: Date.now
    }
  }],
  cancellationReason: String,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancelledAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for appointment end time
appointmentSchema.virtual('endTime').get(function() {
  return new Date(this.scheduledDate.getTime() + this.duration * 60000);
});

// Virtual for time until appointment
appointmentSchema.virtual('timeUntilAppointment').get(function() {
  const now = new Date();
  const timeDiff = this.scheduledDate.getTime() - now.getTime();
  return Math.max(0, timeDiff);
});

// Virtual for is past due
appointmentSchema.virtual('isPastDue').get(function() {
  return new Date() > this.endTime;
});

// Index for better query performance
appointmentSchema.index({ student: 1, scheduledDate: 1 });
appointmentSchema.index({ counselor: 1, scheduledDate: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ scheduledDate: 1 });
appointmentSchema.index({ priority: 1 });

// Pre-save middleware to validate scheduling conflicts
appointmentSchema.pre('save', async function(next) {
  if (this.isModified('scheduledDate') || this.isModified('counselor') || this.isNew) {
    // Check for counselor conflicts
    const conflictingAppointment = await this.constructor.findOne({
      _id: { $ne: this._id },
      counselor: this.counselor,
      status: { $in: ['scheduled', 'confirmed', 'in-progress'] },
      $or: [
        {
          scheduledDate: {
            $lt: this.endTime,
            $gte: this.scheduledDate
          }
        },
        {
          scheduledDate: {
            $lte: this.scheduledDate
          },
          // Calculate end time for existing appointment
          $expr: {
            $gt: [
              { $add: ['$scheduledDate', { $multiply: ['$duration', 60000] }] },
              this.scheduledDate
            ]
          }
        }
      ]
    });

    if (conflictingAppointment) {
      const error = new Error('Counselor has a conflicting appointment at this time');
      error.name = 'ValidationError';
      return next(error);
    }
  }
  next();
});

// Static method to get upcoming appointments
appointmentSchema.statics.getUpcomingAppointments = function(userId, role = 'student', limit = 10) {
  const query = {
    [role]: userId,
    scheduledDate: { $gte: new Date() },
    status: { $in: ['scheduled', 'confirmed'] }
  };

  return this.find(query)
    .populate('student', 'name email avatar')
    .populate('counselor', 'name email avatar')
    .sort({ scheduledDate: 1 })
    .limit(limit);
};

// Static method to get appointments for a date range
appointmentSchema.statics.getAppointmentsInRange = function(userId, role, startDate, endDate) {
  const query = {
    [role]: userId,
    scheduledDate: {
      $gte: startDate,
      $lte: endDate
    }
  };

  return this.find(query)
    .populate('student', 'name email avatar')
    .populate('counselor', 'name email avatar')
    .sort({ scheduledDate: 1 });
};

// Method to reschedule appointment
appointmentSchema.methods.reschedule = function(newDate, reason, rescheduledBy) {
  // Add to reschedule history
  this.rescheduleHistory.push({
    previousDate: this.scheduledDate,
    newDate: newDate,
    reason: reason,
    rescheduledBy: rescheduledBy
  });

  // Update appointment
  this.scheduledDate = newDate;
  this.status = 'scheduled';

  // Reset reminders
  this.reminders.student.sent24h = false;
  this.reminders.student.sent1h = false;
  this.reminders.counselor.sent24h = false;
  this.reminders.counselor.sent1h = false;

  return this.save();
};

// Method to cancel appointment
appointmentSchema.methods.cancel = function(reason, cancelledBy) {
  this.status = 'cancelled';
  this.cancellationReason = reason;
  this.cancelledBy = cancelledBy;
  this.cancelledAt = new Date();

  return this.save();
};

// Method to mark as completed with feedback
appointmentSchema.methods.complete = function(counselorFeedback = {}) {
  this.status = 'completed';
  
  if (counselorFeedback.effectiveness) {
    this.feedback.counselor.effectiveness = counselorFeedback.effectiveness;
  }
  
  if (counselorFeedback.notes) {
    this.feedback.counselor.notes = counselorFeedback.notes;
  }
  
  if (counselorFeedback.followUpRequired !== undefined) {
    this.feedback.counselor.followUpRequired = counselorFeedback.followUpRequired;
  }
  
  this.feedback.counselor.submittedAt = new Date();

  return this.save();
};

// Static method to get appointments needing reminders
appointmentSchema.statics.getAppointmentsNeedingReminders = function() {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);

  return Promise.all([
    // 24-hour reminders
    this.find({
      scheduledDate: {
        $gte: now,
        $lte: in24Hours
      },
      status: { $in: ['scheduled', 'confirmed'] },
      $or: [
        { 'reminders.student.sent24h': false },
        { 'reminders.counselor.sent24h': false }
      ]
    }).populate('student counselor', 'name email'),

    // 1-hour reminders
    this.find({
      scheduledDate: {
        $gte: now,
        $lte: in1Hour
      },
      status: { $in: ['scheduled', 'confirmed'] },
      $or: [
        { 'reminders.student.sent1h': false },
        { 'reminders.counselor.sent1h': false }
      ]
    }).populate('student counselor', 'name email')
  ]);
};

module.exports = mongoose.model('Appointment', appointmentSchema);
