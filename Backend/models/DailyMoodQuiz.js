const mongoose = require('mongoose');

// Daily Mood Quiz Schema - for storing daily quiz templates
const dailyMoodQuizSchema = new mongoose.Schema({
  date: {
    type: String, // YYYY-MM-DD format
    required: true,
    unique: true
  },
  questions: [{
    question: {
      type: String,
      required: true,
      trim: true
    },
    options: [{
      text: {
        type: String,
        required: true
      },
      score: {
        type: Number,
        required: true,
        min: 0,
        max: 4
      }
    }],
    category: {
      type: String,
      enum: ['mood', 'energy', 'stress', 'sleep', 'social', 'productivity', 'anxiety'],
      required: true
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Daily Mood Response Schema - for storing user responses
const dailyMoodResponseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizDate: {
    type: String, // YYYY-MM-DD format
    required: true
  },
  answers: [{
    questionIndex: {
      type: Number,
      required: true
    },
    selectedOption: {
      type: String,
      required: true
    },
    score: {
      type: Number,
      required: true
    }
  }],
  totalScore: {
    type: Number,
    required: true
  },
  moodResult: {
    mood: {
      type: String,
      enum: ['Excellent', 'Good', 'Neutral', 'Low', 'Concerning'],
      required: true
    },
    description: {
      type: String,
      required: true
    },
    tips: [{
      type: String
    }],
    color: {
      type: String,
      default: '#6B7280'
    }
  },
  aiAnalysis: {
    insights: [String],
    recommendations: [String],
    concernAreas: [String],
    strengths: [String]
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index to ensure one response per user per day
dailyMoodResponseSchema.index({ user: 1, quizDate: 1 }, { unique: true });

// Index for date queries
dailyMoodQuizSchema.index({ date: 1 });
dailyMoodResponseSchema.index({ quizDate: -1 });
dailyMoodResponseSchema.index({ user: 1, submittedAt: -1 });

// Static method to get or create today's quiz
dailyMoodQuizSchema.statics.getTodaysQuiz = async function() {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  let todaysQuiz = await this.findOne({ date: today, isActive: true });
  
  if (!todaysQuiz) {
    // Generate new quiz for today
    todaysQuiz = await this.generateDailyQuiz(today);
  }
  
  return todaysQuiz;
};

// Static method to generate a new daily quiz
dailyMoodQuizSchema.statics.generateDailyQuiz = async function(date) {
  const questionPool = [
    {
      question: "How would you describe your overall mood today?",
      options: [
        { text: "Excellent - I feel fantastic and energetic", score: 4 },
        { text: "Good - I feel positive and content", score: 3 },
        { text: "Neutral - I feel okay, neither good nor bad", score: 2 },
        { text: "Low - I feel down or unmotivated", score: 1 },
        { text: "Very low - I feel sad or overwhelmed", score: 0 }
      ],
      category: 'mood'
    },
    {
      question: "How well did you sleep last night?",
      options: [
        { text: "Very well - I feel completely rested", score: 4 },
        { text: "Well - I got good quality sleep", score: 3 },
        { text: "Okay - I slept but don't feel fully rested", score: 2 },
        { text: "Poorly - I had trouble sleeping", score: 1 },
        { text: "Very poorly - I barely slept at all", score: 0 }
      ],
      category: 'sleep'
    },
    {
      question: "How are your energy levels today?",
      options: [
        { text: "Very high - I feel energetic and motivated", score: 4 },
        { text: "Good - I have steady energy throughout the day", score: 3 },
        { text: "Moderate - My energy comes and goes", score: 2 },
        { text: "Low - I feel tired and sluggish", score: 1 },
        { text: "Very low - I feel completely drained", score: 0 }
      ],
      category: 'energy'
    },
    {
      question: "How stressed have you felt today?",
      options: [
        { text: "Not stressed at all - I feel calm and relaxed", score: 4 },
        { text: "Slightly stressed - Minor worries but manageable", score: 3 },
        { text: "Moderately stressed - Some pressure but coping", score: 2 },
        { text: "Very stressed - Feeling overwhelmed", score: 1 },
        { text: "Extremely stressed - Unable to cope well", score: 0 }
      ],
      category: 'stress'
    },
    {
      question: "How satisfied are you with your productivity today?",
      options: [
        { text: "Very satisfied - I accomplished everything I wanted", score: 4 },
        { text: "Satisfied - I got most important things done", score: 3 },
        { text: "Somewhat satisfied - I made some progress", score: 2 },
        { text: "Unsatisfied - I didn't get much done", score: 1 },
        { text: "Very unsatisfied - I felt unproductive", score: 0 }
      ],
      category: 'productivity'
    },
    {
      question: "How connected do you feel to others today?",
      options: [
        { text: "Very connected - I had meaningful interactions", score: 4 },
        { text: "Connected - I felt supported by others", score: 3 },
        { text: "Somewhat connected - Had some social contact", score: 2 },
        { text: "Disconnected - Felt isolated or alone", score: 1 },
        { text: "Very disconnected - Felt completely alone", score: 0 }
      ],
      category: 'social'
    },
    {
      question: "How anxious have you felt today?",
      options: [
        { text: "Not anxious at all - I feel completely calm", score: 4 },
        { text: "Slightly anxious - Minor worries", score: 3 },
        { text: "Moderately anxious - Some nervousness", score: 2 },
        { text: "Very anxious - Significant worry or fear", score: 1 },
        { text: "Extremely anxious - Overwhelming anxiety", score: 0 }
      ],
      category: 'anxiety'
    }
  ];

  // Select 6 questions for today's quiz (ensuring variety)
  const selectedQuestions = [];
  const usedCategories = new Set();
  
  // Shuffle questions
  const shuffledQuestions = questionPool.sort(() => Math.random() - 0.5);
  
  // Select questions ensuring category diversity
  for (const question of shuffledQuestions) {
    if (selectedQuestions.length < 6) {
      if (!usedCategories.has(question.category) || selectedQuestions.length >= 4) {
        selectedQuestions.push(question);
        usedCategories.add(question.category);
      }
    }
  }
  
  // If we need more questions, add them regardless of category
  while (selectedQuestions.length < 6 && selectedQuestions.length < questionPool.length) {
    for (const question of shuffledQuestions) {
      if (!selectedQuestions.includes(question) && selectedQuestions.length < 6) {
        selectedQuestions.push(question);
      }
    }
  }

  const newQuiz = await this.create({
    date,
    questions: selectedQuestions,
    isActive: true
  });

  return newQuiz;
};

// Static method to analyze mood based on total score
dailyMoodResponseSchema.statics.analyzeMood = function(totalScore, maxPossibleScore = 24) {
  const percentage = (totalScore / maxPossibleScore) * 100;
  
  if (percentage >= 80) {
    return {
      mood: 'Excellent',
      description: 'You seem to be in an excellent mood today! You\'re feeling positive, energetic, and well-balanced.',
      tips: [
        'Keep up the great self-care routine!',
        'Share your positive energy with others',
        'Take a moment to appreciate what\'s going well',
        'Consider what specific things contributed to feeling this good'
      ],
      color: '#10B981' // Green
    };
  } else if (percentage >= 65) {
    return {
      mood: 'Good',
      description: 'You\'re having a good day overall! You feel generally positive with minor areas that could use attention.',
      tips: [
        'Continue with your current positive habits',
        'Address any small stressors before they grow',
        'Take time for activities you enjoy',
        'Connect with friends or family'
      ],
      color: '#3B82F6' // Blue
    };
  } else if (percentage >= 45) {
    return {
      mood: 'Neutral',
      description: 'You\'re feeling okay today - not particularly high or low. This is a normal part of life\'s ups and downs.',
      tips: [
        'Try a small activity that usually makes you feel good',
        'Take a short walk or do some light exercise',
        'Practice gratitude by listing 3 things you\'re thankful for',
        'Reach out to a friend for a chat'
      ],
      color: '#F59E0B' // Yellow
    };
  } else if (percentage >= 25) {
    return {
      mood: 'Low',
      description: 'You seem to be having a challenging day. It\'s important to be gentle with yourself and take small steps toward feeling better.',
      tips: [
        'Practice self-compassion - be kind to yourself',
        'Try some deep breathing or meditation',
        'Do one small thing that brings you comfort',
        'Consider talking to someone you trust',
        'Ensure you\'re getting enough rest and nutrition'
      ],
      color: '#EF4444' // Red
    };
  } else {
    return {
      mood: 'Concerning',
      description: 'You\'re going through a particularly difficult time. Please remember that you\'re not alone and support is available.',
      tips: [
        'Consider reaching out to a mental health professional',
        'Talk to a trusted friend, family member, or counselor',
        'Focus on basic self-care: sleep, nutrition, and hydration',
        'Try gentle activities like listening to music or taking a warm bath',
        'Remember that difficult feelings are temporary',
        'If you\'re having thoughts of self-harm, please seek immediate help'
      ],
      color: '#DC2626' // Dark red
    };
  }
};

// Method to check if user has already taken today's quiz
dailyMoodResponseSchema.statics.hasUserTakenTodaysQuiz = async function(userId) {
  const today = new Date().toISOString().split('T')[0];
  const existingResponse = await this.findOne({ user: userId, quizDate: today });
  return !!existingResponse;
};

// Method to get user's mood history
dailyMoodResponseSchema.statics.getUserMoodHistory = function(userId, days = 30) {
  return this.find({ user: userId })
    .sort({ quizDate: -1 })
    .limit(days)
    .select('quizDate totalScore moodResult.mood moodResult.color submittedAt');
};

const DailyMoodQuiz = mongoose.model('DailyMoodQuiz', dailyMoodQuizSchema);
const DailyMoodResponse = mongoose.model('DailyMoodResponse', dailyMoodResponseSchema);

module.exports = { DailyMoodQuiz, DailyMoodResponse };
