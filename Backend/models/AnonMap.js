const mongoose = require('mongoose');

const anonMapSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true
  },
  anonName: {
    type: String,
    required: true
  },
  sessionId: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastUsed: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: function() {
      // Anonymous names expire after 24 hours of inactivity
      return new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
  }
}, {
  timestamps: true
});

// Compound index to ensure one anonymous name per user per group per session
anonMapSchema.index({ userId: 1, groupId: 1, sessionId: 1 }, { unique: true });
anonMapSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
anonMapSchema.index({ groupId: 1, isActive: 1 });

// Static method to get or create anonymous name for user in group
anonMapSchema.statics.getAnonName = async function(userId, groupId, sessionId) {
  try {
    // Try to find existing active mapping
    let mapping = await this.findOne({
      userId,
      groupId,
      sessionId,
      isActive: true,
      expiresAt: { $gt: new Date() }
    });

    if (mapping) {
      // Update last used time
      mapping.lastUsed = new Date();
      mapping.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await mapping.save();
      return mapping.anonName;
    }

    // Generate new anonymous name
    const adjectives = [
      'Brave', 'Kind', 'Strong', 'Wise', 'Gentle', 'Bright', 'Calm', 'Bold',
      'Swift', 'Noble', 'Quiet', 'Fierce', 'Warm', 'Cool', 'Sharp', 'Soft'
    ];
    
    const nouns = [
      'Heart', 'Soul', 'Spirit', 'Mind', 'Star', 'Light', 'Hope', 'Dream',
      'Voice', 'Path', 'Wave', 'Fire', 'Wind', 'Stone', 'River', 'Moon'
    ];

    let anonName;
    let attempts = 0;
    const maxAttempts = 10;

    // Ensure unique anonymous name within the group
    do {
      const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
      const noun = nouns[Math.floor(Math.random() * nouns.length)];
      const number = Math.floor(Math.random() * 999) + 1;
      anonName = `${adjective}${noun}${number}`;
      
      // Check if this name is already used in this group
      const existingName = await this.findOne({
        groupId,
        anonName,
        isActive: true,
        expiresAt: { $gt: new Date() }
      });

      if (!existingName) break;
      attempts++;
    } while (attempts < maxAttempts);

    // Create new mapping
    mapping = await this.create({
      userId,
      groupId,
      anonName,
      sessionId,
      isActive: true,
      lastUsed: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    return mapping.anonName;
  } catch (error) {
    console.error('Error getting anonymous name:', error);
    // Fallback to simple random name
    const adjectives = ['Anonymous', 'Mystery', 'Hidden', 'Secret'];
    const number = Math.floor(Math.random() * 9999) + 1;
    return `${adjectives[Math.floor(Math.random() * adjectives.length)]}${number}`;
  }
};

// Static method to deactivate user's anonymous names in a group
anonMapSchema.statics.deactivateUserInGroup = async function(userId, groupId) {
  return this.updateMany(
    { userId, groupId, isActive: true },
    { 
      isActive: false,
      expiresAt: new Date()
    }
  );
};

// Static method to get active anonymous users in a group
anonMapSchema.statics.getActiveAnonUsers = async function(groupId) {
  return this.find({
    groupId,
    isActive: true,
    expiresAt: { $gt: new Date() }
  })
  .populate('userId', 'name')
  .select('anonName lastUsed userId');
};

// Static method to cleanup expired mappings
anonMapSchema.statics.cleanupExpired = async function() {
  const result = await this.deleteMany({
    expiresAt: { $lt: new Date() }
  });
  
  console.log(`Cleaned up ${result.deletedCount} expired anonymous mappings`);
  return result;
};

// Method to extend expiry
anonMapSchema.methods.extendExpiry = function(hours = 24) {
  this.expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  this.lastUsed = new Date();
  return this.save();
};

// Pre-save middleware to update lastUsed
anonMapSchema.pre('save', function(next) {
  if (this.isModified('anonName') || this.isModified('isActive')) {
    this.lastUsed = new Date();
  }
  next();
});

module.exports = mongoose.model('AnonMap', anonMapSchema);
