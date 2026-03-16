const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'rating', 'text', 'yes-no'],
    required: true
  },
  options: [{
    text: String,
    score: Number
  }],
  correctAnswer: String, // For knowledge-based quizzes
  weight: {
    type: Number,
    default: 1
  }
});

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  category: {
    type: String,
    required: true,
    enum: ['mental-health-assessment', 'anxiety', 'depression', 'stress', 'wellness', 'knowledge', 'personality']
  },
  type: {
    type: String,
    enum: ['assessment', 'knowledge', 'wellness-check'],
    required: true
  },
  questions: [questionSchema],
  scoringSystem: {
    type: String,
    enum: ['sum', 'average', 'weighted', 'percentage'],
    default: 'sum'
  },
  resultRanges: [{
    minScore: Number,
    maxScore: Number,
    label: String,
    description: String,
    recommendations: [String],
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical']
    }
  }],
  duration: {
    type: Number, // in minutes
    default: 10
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tags: [String],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  statistics: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const quizResultSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  answers: [{
    questionId: mongoose.Schema.Types.ObjectId,
    answer: mongoose.Schema.Types.Mixed, // Can be string, number, or array
    score: Number,
    timeSpent: Number // in seconds
  }],
  totalScore: {
    type: Number,
    required: true
  },
  percentage: Number,
  result: {
    label: String,
    description: String,
    recommendations: [String],
    riskLevel: String
  },
  aiAnalysis: {
    insights: [String],
    concernAreas: [String],
    strengths: [String],
    nextSteps: [String],
    followUpRecommended: Boolean
  },
  timeStarted: {
    type: Date,
    required: true
  },
  timeCompleted: {
    type: Date,
    required: true
  },
  duration: Number, // in seconds
  isCompleted: {
    type: Boolean,
    default: true
  },
  sharedWithCounselor: {
    type: Boolean,
    default: false
  },
  notes: String
}, {
  timestamps: true
});

// Virtual for quiz question count
quizSchema.virtual('questionCount').get(function() {
  return this.questions ? this.questions.length : 0;
});

// Virtual for estimated completion time
quizSchema.virtual('estimatedTime').get(function() {
  const questionCount = this.questionCount;
  return Math.ceil(questionCount * 0.5); // 30 seconds per question
});

// Index for better query performance
quizSchema.index({ category: 1 });
quizSchema.index({ type: 1 });
quizSchema.index({ isActive: 1 });
quizSchema.index({ createdBy: 1 });

quizResultSchema.index({ user: 1, quiz: 1 });
quizResultSchema.index({ user: 1, createdAt: -1 });
quizResultSchema.index({ 'result.riskLevel': 1 });

// Update quiz statistics when a result is saved
quizResultSchema.post('save', async function() {
  const Quiz = mongoose.model('Quiz');
  const QuizResult = mongoose.model('QuizResult');
  
  const stats = await QuizResult.aggregate([
    { $match: { quiz: this.quiz } },
    {
      $group: {
        _id: null,
        totalAttempts: { $sum: 1 },
        averageScore: { $avg: '$totalScore' },
        completedAttempts: {
          $sum: { $cond: [{ $eq: ['$isCompleted', true] }, 1, 0] }
        }
      }
    }
  ]);
  
  if (stats.length > 0) {
    const stat = stats[0];
    await Quiz.findByIdAndUpdate(this.quiz, {
      'statistics.totalAttempts': stat.totalAttempts,
      'statistics.averageScore': Math.round(stat.averageScore * 100) / 100,
      'statistics.completionRate': Math.round((stat.completedAttempts / stat.totalAttempts) * 100)
    });
  }
});

// Static method to get user's quiz history
quizResultSchema.statics.getUserHistory = function(userId, limit = 10) {
  return this.find({ user: userId })
    .populate('quiz', 'title category type')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get high-risk results
quizResultSchema.statics.getHighRiskResults = function() {
  return this.find({
    'result.riskLevel': { $in: ['high', 'critical'] },
    sharedWithCounselor: false
  })
  .populate('user', 'name email')
  .populate('quiz', 'title category')
  .sort({ createdAt: -1 });
};

// Method to calculate result based on answers
quizSchema.methods.calculateResult = function(answers) {
  let totalScore = 0;
  let maxPossibleScore = 0;
  
  answers.forEach(answer => {
    const question = this.questions.id(answer.questionId);
    if (question) {
      totalScore += answer.score || 0;
      
      // Calculate max possible score based on question type
      if (question.type === 'multiple-choice') {
        const maxScore = Math.max(...question.options.map(opt => opt.score || 0));
        maxPossibleScore += maxScore * (question.weight || 1);
      } else if (question.type === 'rating') {
        maxPossibleScore += 10 * (question.weight || 1); // Assuming 1-10 scale
      }
    }
  });
  
  const percentage = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
  
  // Find appropriate result range
  const resultRange = this.resultRanges.find(range => 
    totalScore >= range.minScore && totalScore <= range.maxScore
  );
  
  return {
    totalScore,
    percentage: Math.round(percentage * 100) / 100,
    result: resultRange || {
      label: 'No specific range',
      description: 'Score calculated successfully',
      recommendations: [],
      riskLevel: 'low'
    }
  };
};

const Quiz = mongoose.model('Quiz', quizSchema);
const QuizResult = mongoose.model('QuizResult', quizResultSchema);

module.exports = { Quiz, QuizResult };
