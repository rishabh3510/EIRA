const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderAnonId: {
    type: String,
    required: true,
    default: function() {
      const adjectives = ['Brave', 'Kind', 'Strong', 'Wise', 'Gentle', 'Bright', 'Calm', 'Bold', 'Swift', 'Noble'];
      const nouns = ['Heart', 'Soul', 'Spirit', 'Mind', 'Star', 'Light', 'Hope', 'Dream', 'Voice', 'Path'];
      const number = Math.floor(Math.random() * 999) + 1;
      return `${adjectives[Math.floor(Math.random() * adjectives.length)]}${nouns[Math.floor(Math.random() * nouns.length)]}${number}`;
    }
  },
  text: {
    type: String,
    required: true,
    maxlength: [1000, 'Message cannot be more than 1000 characters'],
    trim: true
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  isAnonymous: {
    type: Boolean,
    default: true
  },
  attachments: [{
    url: String,
    type: String,
    name: String,
    size: Number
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
  }],
  isEdited: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
messageSchema.index({ groupId: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ isDeleted: 1 });
messageSchema.index({ createdAt: -1 });

// Virtual for formatted timestamp
messageSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diffInMs = now - this.createdAt;
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInHours < 24) return `${diffInHours}h ago`;
  if (diffInDays < 7) return `${diffInDays}d ago`;
  
  return this.createdAt.toLocaleDateString();
});

// Static method to get messages for a group
messageSchema.statics.getGroupMessages = function(groupId, limit = 50, skip = 0) {
  return this.find({ 
    groupId, 
    isDeleted: false 
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(skip)
  .populate('sender', 'name avatar')
  .populate('reactions.user', 'name avatar');
};

// Static method to get recent messages
messageSchema.statics.getRecentMessages = function(groupId, limit = 10) {
  return this.find({ 
    groupId, 
    isDeleted: false 
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('sender', 'name avatar');
};

// Method to add reaction
messageSchema.methods.addReaction = function(userId, emoji) {
  const existingReaction = this.reactions.find(r => 
    r.user.toString() === userId.toString() && r.emoji === emoji
  );

  if (existingReaction) {
    // Remove reaction if it already exists
    this.reactions.pull(existingReaction._id);
  } else {
    // Add new reaction
    this.reactions.push({
      user: userId,
      emoji,
      createdAt: new Date()
    });
  }

  return this.save();
};

// Method to report message
messageSchema.methods.reportMessage = function(userId, reason) {
  const existingReport = this.reportedBy.find(r => 
    r.user.toString() === userId.toString()
  );

  if (!existingReport) {
    this.reportedBy.push({
      user: userId,
      reason,
      reportedAt: new Date()
    });
    this.isReported = true;
  }

  return this.save();
};

// Method to edit message
messageSchema.methods.editMessage = function(newContent) {
  if (this.text !== newContent) {
    this.editHistory.push({
      content: this.text,
      editedAt: new Date()
    });
    this.text = newContent;
    this.isEdited = true;
  }

  return this.save();
};

module.exports = mongoose.model('Message', messageSchema);
