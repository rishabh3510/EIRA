const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: [2000, 'Message cannot be more than 2000 characters']
  },
  attachments: [{
    name: String,
    url: String,
    type: String,
    size: Number
  }],
  isInternal: {
    type: Boolean,
    default: false // Internal messages are only visible to staff
  }
}, {
  timestamps: true
});

const supportTicketSchema = new mongoose.Schema({
  ticketNumber: {
    type: String,
    unique: true,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot be more than 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  category: {
    type: String,
    required: true,
    enum: [
      'technical-issue',
      'account-problem',
      'feature-request',
      'bug-report',
      'general-inquiry',
      'mental-health-concern',
      'privacy-concern',
      'billing-issue',
      'other'
    ]
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['open', 'in-progress', 'waiting-for-user', 'resolved', 'closed'],
    default: 'open'
  },
  tags: [String],
  messages: [messageSchema],
  resolution: {
    summary: String,
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: Date,
    resolutionTime: Number // in minutes
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    submittedAt: Date
  },
  metadata: {
    userAgent: String,
    ipAddress: String,
    deviceInfo: String,
    browserInfo: String
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  escalatedAt: Date,
  escalatedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for response time
supportTicketSchema.virtual('responseTime').get(function() {
  if (this.messages.length > 1) {
    const firstMessage = this.messages[0];
    const firstResponse = this.messages.find(msg => 
      msg.sender.toString() !== this.user.toString()
    );
    
    if (firstResponse) {
      return Math.floor((firstResponse.createdAt - firstMessage.createdAt) / (1000 * 60)); // in minutes
    }
  }
  return null;
});

// Virtual for time since last update
supportTicketSchema.virtual('timeSinceLastUpdate').get(function() {
  return Math.floor((Date.now() - this.lastActivity) / (1000 * 60)); // in minutes
});

// Virtual for is overdue
supportTicketSchema.virtual('isOverdue').get(function() {
  const now = new Date();
  const hoursSinceCreated = (now - this.createdAt) / (1000 * 60 * 60);
  
  // Define SLA based on priority
  const slaHours = {
    urgent: 1,
    high: 4,
    medium: 24,
    low: 72
  };
  
  return hoursSinceCreated > slaHours[this.priority] && this.status !== 'resolved' && this.status !== 'closed';
});

// Index for better query performance
supportTicketSchema.index({ ticketNumber: 1 });
supportTicketSchema.index({ user: 1 });
supportTicketSchema.index({ assignedTo: 1 });
supportTicketSchema.index({ status: 1 });
supportTicketSchema.index({ priority: 1 });
supportTicketSchema.index({ category: 1 });
supportTicketSchema.index({ createdAt: -1 });
supportTicketSchema.index({ lastActivity: -1 });

// Generate unique ticket number
supportTicketSchema.pre('save', async function(next) {
  if (this.isNew) {
    const count = await this.constructor.countDocuments();
    this.ticketNumber = `EIRA-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// Update last activity on message addition
supportTicketSchema.pre('save', function(next) {
  if (this.isModified('messages')) {
    this.lastActivity = new Date();
  }
  next();
});

// Add message to ticket
supportTicketSchema.methods.addMessage = function(messageData) {
  this.messages.push(messageData);
  this.lastActivity = new Date();
  
  // Update status if user responds to waiting ticket
  if (this.status === 'waiting-for-user' && 
      messageData.sender.toString() === this.user.toString()) {
    this.status = 'in-progress';
  }
  
  return this.save();
};

// Assign ticket to staff member
supportTicketSchema.methods.assignTo = function(staffId) {
  this.assignedTo = staffId;
  this.status = 'in-progress';
  this.lastActivity = new Date();
  return this.save();
};

// Resolve ticket
supportTicketSchema.methods.resolve = function(resolution, resolvedBy) {
  this.status = 'resolved';
  this.resolution = {
    summary: resolution,
    resolvedBy: resolvedBy,
    resolvedAt: new Date(),
    resolutionTime: Math.floor((Date.now() - this.createdAt) / (1000 * 60))
  };
  this.lastActivity = new Date();
  return this.save();
};

// Escalate ticket
supportTicketSchema.methods.escalate = function(escalatedTo) {
  this.priority = this.priority === 'low' ? 'medium' : 
                  this.priority === 'medium' ? 'high' : 'urgent';
  this.isUrgent = true;
  this.escalatedAt = new Date();
  this.escalatedTo = escalatedTo;
  this.lastActivity = new Date();
  return this.save();
};

// Static method to get overdue tickets
supportTicketSchema.statics.getOverdueTickets = function() {
  const now = new Date();
  
  return this.aggregate([
    {
      $match: {
        status: { $nin: ['resolved', 'closed'] }
      }
    },
    {
      $addFields: {
        hoursSinceCreated: {
          $divide: [{ $subtract: [now, '$createdAt'] }, 1000 * 60 * 60]
        },
        slaHours: {
          $switch: {
            branches: [
              { case: { $eq: ['$priority', 'urgent'] }, then: 1 },
              { case: { $eq: ['$priority', 'high'] }, then: 4 },
              { case: { $eq: ['$priority', 'medium'] }, then: 24 },
              { case: { $eq: ['$priority', 'low'] }, then: 72 }
            ],
            default: 24
          }
        }
      }
    },
    {
      $match: {
        $expr: { $gt: ['$hoursSinceCreated', '$slaHours'] }
      }
    },
    {
      $sort: { createdAt: 1 }
    }
  ]);
};

// Static method to get ticket statistics
supportTicketSchema.statics.getTicketStats = function(dateRange = {}) {
  const matchStage = {};
  
  if (dateRange.start || dateRange.end) {
    matchStage.createdAt = {};
    if (dateRange.start) matchStage.createdAt.$gte = new Date(dateRange.start);
    if (dateRange.end) matchStage.createdAt.$lte = new Date(dateRange.end);
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalTickets: { $sum: 1 },
        openTickets: {
          $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] }
        },
        inProgressTickets: {
          $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] }
        },
        resolvedTickets: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        },
        closedTickets: {
          $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
        },
        urgentTickets: {
          $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] }
        },
        averageResolutionTime: {
          $avg: {
            $cond: [
              { $ne: ['$resolution.resolutionTime', null] },
              '$resolution.resolutionTime',
              null
            ]
          }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
