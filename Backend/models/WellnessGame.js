const mongoose = require('mongoose');

const gameSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  score: {
    type: Number,
    default: 0
  },
  duration: {
    type: Number, // in seconds
    required: true
  },
  completedAt: {
    type: Date,
    default: Date.now
  },
  moodBefore: {
    type: Number,
    min: 1,
    max: 10
  },
  moodAfter: {
    type: Number,
    min: 1,
    max: 10
  },
  feedback: {
    type: String,
    maxlength: 500
  }
});

const wellnessGameSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Game title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Game description is required'],
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  category: {
    type: String,
    required: true,
    enum: ['mindfulness', 'breathing', 'meditation', 'cognitive', 'relaxation', 'focus', 'gratitude', 'mood-boost']
  },
  type: {
    type: String,
    required: true,
    enum: ['interactive', 'guided', 'timed', 'challenge']
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'easy'
  },
  estimatedDuration: {
    type: Number, // in minutes
    required: true,
    min: 1,
    max: 60
  },
  instructions: [{
    step: Number,
    text: String,
    duration: Number, // in seconds for timed steps
    image: String, // URL to instruction image
    audio: String // URL to audio guide
  }],
  gameData: {
    // Flexible field for game-specific data
    type: mongoose.Schema.Types.Mixed
  },
  benefits: [String],
  tags: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessions: [gameSessionSchema],
  statistics: {
    totalSessions: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    averageDuration: {
      type: Number,
      default: 0
    },
    averageMoodImprovement: {
      type: Number,
      default: 0
    },
    uniqueUsers: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const userGameProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  game: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WellnessGame',
    required: true
  },
  totalSessions: {
    type: Number,
    default: 0
  },
  totalDuration: {
    type: Number, // in seconds
    default: 0
  },
  bestScore: {
    type: Number,
    default: 0
  },
  averageScore: {
    type: Number,
    default: 0
  },
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  lastPlayedAt: Date,
  achievements: [{
    name: String,
    description: String,
    unlockedAt: {
      type: Date,
      default: Date.now
    },
    icon: String
  }],
  preferences: {
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy'
    },
    reminderEnabled: {
      type: Boolean,
      default: true
    },
    reminderTime: String // HH:MM format
  }
}, {
  timestamps: true
});

// Virtual for average session duration
wellnessGameSchema.virtual('averageSessionDuration').get(function() {
  return this.sessions.length > 0 
    ? Math.round(this.sessions.reduce((sum, session) => sum + session.duration, 0) / this.sessions.length)
    : 0;
});

// Virtual for popularity score
wellnessGameSchema.virtual('popularityScore').get(function() {
  const recentSessions = this.sessions.filter(session => 
    session.completedAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
  );
  return recentSessions.length;
});

// Index for better query performance
wellnessGameSchema.index({ category: 1 });
wellnessGameSchema.index({ type: 1 });
wellnessGameSchema.index({ isActive: 1 });
wellnessGameSchema.index({ 'statistics.totalSessions': -1 });

userGameProgressSchema.index({ user: 1, game: 1 }, { unique: true });
userGameProgressSchema.index({ user: 1 });
userGameProgressSchema.index({ lastPlayedAt: -1 });

// Update game statistics when a session is added
wellnessGameSchema.methods.addSession = async function(sessionData) {
  this.sessions.push(sessionData);
  
  // Update statistics
  this.statistics.totalSessions = this.sessions.length;
  
  const scores = this.sessions.map(s => s.score).filter(s => s > 0);
  this.statistics.averageScore = scores.length > 0 
    ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length * 100) / 100
    : 0;
  
  const durations = this.sessions.map(s => s.duration);
  this.statistics.averageDuration = Math.round(durations.reduce((sum, dur) => sum + dur, 0) / durations.length);
  
  const moodImprovements = this.sessions
    .filter(s => s.moodBefore && s.moodAfter)
    .map(s => s.moodAfter - s.moodBefore);
  
  this.statistics.averageMoodImprovement = moodImprovements.length > 0
    ? Math.round(moodImprovements.reduce((sum, imp) => sum + imp, 0) / moodImprovements.length * 100) / 100
    : 0;
  
  // Count unique users
  const uniqueUserIds = [...new Set(this.sessions.map(s => s.user.toString()))];
  this.statistics.uniqueUsers = uniqueUserIds.length;
  
  return this.save();
};

// Static method to get popular games
wellnessGameSchema.statics.getPopularGames = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 'statistics.totalSessions': -1 })
    .limit(limit)
    .populate('createdBy', 'name');
};

// Static method to get recommended games for user
wellnessGameSchema.statics.getRecommendedGames = function(userId, limit = 5) {
  // This is a simple recommendation - in production, you'd use more sophisticated algorithms
  return this.find({ 
    isActive: true,
    'sessions.user': { $ne: userId } // Games user hasn't played
  })
    .sort({ 'statistics.averageMoodImprovement': -1 })
    .limit(limit)
    .populate('createdBy', 'name');
};

// Method to check and award achievements
userGameProgressSchema.methods.checkAchievements = function() {
  const newAchievements = [];
  
  // First time playing
  if (this.totalSessions === 1) {
    newAchievements.push({
      name: 'First Steps',
      description: 'Completed your first wellness game',
      icon: '🌱'
    });
  }
  
  // Streak achievements
  if (this.currentStreak === 7) {
    newAchievements.push({
      name: 'Week Warrior',
      description: 'Played for 7 days in a row',
      icon: '🔥'
    });
  }
  
  if (this.currentStreak === 30) {
    newAchievements.push({
      name: 'Monthly Master',
      description: 'Played for 30 days in a row',
      icon: '👑'
    });
  }
  
  // Session count achievements
  if (this.totalSessions === 10) {
    newAchievements.push({
      name: 'Dedicated Player',
      description: 'Completed 10 game sessions',
      icon: '⭐'
    });
  }
  
  if (this.totalSessions === 50) {
    newAchievements.push({
      name: 'Wellness Champion',
      description: 'Completed 50 game sessions',
      icon: '🏆'
    });
  }
  
  // Add new achievements
  newAchievements.forEach(achievement => {
    const exists = this.achievements.some(a => a.name === achievement.name);
    if (!exists) {
      this.achievements.push(achievement);
    }
  });
  
  return newAchievements;
};

const WellnessGame = mongoose.model('WellnessGame', wellnessGameSchema);
const UserGameProgress = mongoose.model('UserGameProgress', userGameProgressSchema);

module.exports = { WellnessGame, UserGameProgress };
