const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: [1000, 'Message cannot be more than 1000 characters']
  },
  isAnonymous: {
    type: Boolean,
    default: true
  },
  anonymousName: {
    type: String,
    default: function() {
      const adjectives = ['Brave', 'Kind', 'Strong', 'Wise', 'Gentle', 'Bright', 'Calm', 'Bold'];
      const nouns = ['Heart', 'Soul', 'Spirit', 'Mind', 'Star', 'Light', 'Hope', 'Dream'];
      return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
    }
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  attachments: [{
    url: String,
    type: String,
    name: String
  }],
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isReported: {
    type: Boolean,
    default: false
  },
  reportedBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    reportedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  editHistory: [{
    content: String,
    editedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true,
    maxlength: [50, 'Group name cannot be more than 50 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  category: {
    type: String,
    required: true,
    enum: ['anxiety', 'depression', 'stress', 'relationships', 'academic', 'general', 'crisis-support', 'peer-support']
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  moderators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'moderator', 'admin'],
      default: 'member'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastSeen: Date
  }],
  messages: [messageSchema],
  settings: {
    isPrivate: {
      type: Boolean,
      default: false
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    maxMembers: {
      type: Number,
      default: 100,
      max: 500
    },
    allowAnonymous: {
      type: Boolean,
      default: true
    },
    allowFileSharing: {
      type: Boolean,
      default: true
    },
    moderationLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  },
  rules: [{
    title: String,
    description: String
  }],
  tags: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  statistics: {
    totalMessages: {
      type: Number,
      default: 0
    },
    activeMembers: {
      type: Number,
      default: 0
    },
    lastActivity: Date
  },
  pendingRequests: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    },
    message: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for member count
groupSchema.virtual('memberCount').get(function() {
  return this.members ? this.members.filter(member => member.isActive).length : 0;
});

// Virtual for recent activity
groupSchema.virtual('recentActivity').get(function() {
  if (this.messages && this.messages.length > 0) {
    return this.messages[this.messages.length - 1].createdAt;
  }
  return this.createdAt;
});

// Index for better query performance
groupSchema.index({ category: 1 });
groupSchema.index({ 'members.user': 1 });
groupSchema.index({ creator: 1 });
groupSchema.index({ isActive: 1 });
groupSchema.index({ 'settings.isPrivate': 1 });

// Update statistics when messages are added
groupSchema.methods.updateStatistics = function() {
  this.statistics.totalMessages = this.messages.length;
  this.statistics.activeMembers = this.members.filter(member => member.isActive).length;
  this.statistics.lastActivity = new Date();
};

// Add message to group
groupSchema.methods.addMessage = function(messageData) {
  this.messages.push(messageData);
  this.updateStatistics();
  return this.save();
};

// Add member to group
groupSchema.methods.addMember = function(userId, role = 'member') {
  const existingMember = this.members.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (existingMember) {
    existingMember.isActive = true;
    existingMember.role = role;
  } else {
    this.members.push({
      user: userId,
      role: role
    });
  }
  
  this.updateStatistics();
  return this.save();
};

// Remove member from group
groupSchema.methods.removeMember = function(userId) {
  const memberIndex = this.members.findIndex(member => 
    member.user.toString() === userId.toString()
  );
  
  if (memberIndex > -1) {
    this.members[memberIndex].isActive = false;
    this.updateStatistics();
    return this.save();
  }
  
  return Promise.resolve(this);
};

// Static method to get user's groups
groupSchema.statics.getUserGroups = function(userId) {
  return this.find({
    'members.user': userId,
    'members.isActive': true,
    isActive: true
  })
  .populate('creator', 'name avatar')
  .populate('members.user', 'name avatar')
  .sort({ 'statistics.lastActivity': -1 });
};

module.exports = mongoose.model('Group', groupSchema);
