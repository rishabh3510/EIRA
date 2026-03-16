const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  content: {
    type: String,
    required: [true, 'Journal content is required'],
    maxlength: [5000, 'Content cannot be more than 5000 characters']
  },
  mood: {
    type: Number,
    required: true,
    min: [1, 'Mood rating must be between 1 and 10'],
    max: [10, 'Mood rating must be between 1 and 10']
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [20, 'Tag cannot be more than 20 characters']
  }],
  isSharedWithCounselor: {
    type: Boolean,
    default: false
  },
  sharedAt: Date,
  aiAnalysis: {
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'mixed']
    },
    emotionalState: [String],
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low'
    },
    suggestions: [String],
    keyWords: [String],
    analyzedAt: Date
  },
  attachments: [{
    type: String, // Cloudinary URLs
    fileType: String,
    originalName: String
  }],
  isPrivate: {
    type: Boolean,
    default: true
  },
  viewCount: {
    type: Number,
    default: 0
  },
  lastModified: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for word count
journalSchema.virtual('wordCount').get(function() {
  return this.content ? this.content.split(/\s+/).length : 0;
});

// Virtual for reading time (average 200 words per minute)
journalSchema.virtual('readingTime').get(function() {
  const words = this.wordCount;
  return Math.ceil(words / 200);
});

// Index for better query performance
journalSchema.index({ user: 1, createdAt: -1 });
journalSchema.index({ tags: 1 });
journalSchema.index({ mood: 1 });
journalSchema.index({ 'aiAnalysis.riskLevel': 1 });
journalSchema.index({ isSharedWithCounselor: 1 });

// Update lastModified on save
journalSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.lastModified = Date.now();
  }
  next();
});

// Static method to get mood statistics for a user
journalSchema.statics.getMoodStats = function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        averageMood: { $avg: '$mood' },
        totalEntries: { $sum: 1 },
        moodDistribution: {
          $push: '$mood'
        }
      }
    }
  ]);
};

// Static method to get entries that need counselor attention
journalSchema.statics.getHighRiskEntries = function() {
  return this.find({
    'aiAnalysis.riskLevel': { $in: ['high', 'critical'] },
    isSharedWithCounselor: false
  })
  .populate('user', 'name email')
  .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Journal', journalSchema);
