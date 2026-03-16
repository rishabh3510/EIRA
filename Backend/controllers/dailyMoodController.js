const { DailyMoodQuiz, DailyMoodResponse } = require('../models/DailyMoodQuiz');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get today's daily mood quiz
// @route   GET /api/quiz/daily/today
// @access  Private
const getTodaysQuiz = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  // Check if user has already taken today's quiz
  const hasAlreadyTaken = await DailyMoodResponse.hasUserTakenTodaysQuiz(req.user._id);
  
  if (hasAlreadyTaken) {
    const existingResponse = await DailyMoodResponse.findOne({ 
      user: req.user._id, 
      quizDate: today 
    });
    
    return res.status(200).json({
      success: true,
      alreadyTaken: true,
      message: 'You have already completed today\'s mood quiz',
      data: {
        result: existingResponse.moodResult,
        submittedAt: existingResponse.submittedAt,
        totalScore: existingResponse.totalScore
      }
    });
  }
  
  // Get or generate today's quiz
  const todaysQuiz = await DailyMoodQuiz.getTodaysQuiz();
  
  res.status(200).json({
    success: true,
    alreadyTaken: false,
    data: {
      quiz: todaysQuiz,
      date: today
    }
  });
});

// @desc    Submit daily mood quiz answers
// @route   POST /api/quiz/daily/submit
// @access  Private
const submitDailyQuiz = asyncHandler(async (req, res) => {
  const { answers, quizDate } = req.body;
  
  if (!answers || !Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Quiz answers are required'
    });
  }
  
  if (!quizDate) {
    return res.status(400).json({
      success: false,
      message: 'Quiz date is required'
    });
  }
  
  // Check if user has already taken this day's quiz
  const existingResponse = await DailyMoodResponse.findOne({
    user: req.user._id,
    quizDate: quizDate
  });
  
  if (existingResponse) {
    return res.status(400).json({
      success: false,
      message: 'You have already completed the quiz for this date'
    });
  }
  
  // Get the quiz for validation
  const quiz = await DailyMoodQuiz.findOne({ date: quizDate, isActive: true });
  
  if (!quiz) {
    return res.status(404).json({
      success: false,
      message: 'Quiz not found for the specified date'
    });
  }
  
  // Validate and process answers
  if (answers.length !== quiz.questions.length) {
    return res.status(400).json({
      success: false,
      message: 'Number of answers must match number of questions'
    });
  }
  
  let totalScore = 0;
  const processedAnswers = [];
  
  answers.forEach((answer, index) => {
    const question = quiz.questions[index];
    const selectedOption = question.options.find(opt => opt.text === answer.selectedOption);
    
    if (!selectedOption) {
      throw new Error(`Invalid answer for question ${index + 1}`);
    }
    
    processedAnswers.push({
      questionIndex: index,
      selectedOption: answer.selectedOption,
      score: selectedOption.score
    });
    
    totalScore += selectedOption.score;
  });
  
  // Calculate maximum possible score
  const maxPossibleScore = quiz.questions.reduce((sum, question) => {
    const maxQuestionScore = Math.max(...question.options.map(opt => opt.score));
    return sum + maxQuestionScore;
  }, 0);
  
  // Analyze mood based on total score
  const moodResult = DailyMoodResponse.analyzeMood(totalScore, maxPossibleScore);
  
  // Create the response record
  const dailyResponse = await DailyMoodResponse.create({
    user: req.user._id,
    quizDate: quizDate,
    answers: processedAnswers,
    totalScore: totalScore,
    moodResult: moodResult
  });
  
  // Optional: Generate AI analysis if AI service is available
  try {
    const aiAnalysis = await generateAIMoodAnalysis(processedAnswers, quiz.questions, moodResult);
    if (aiAnalysis) {
      dailyResponse.aiAnalysis = aiAnalysis;
      await dailyResponse.save();
    }
  } catch (aiError) {
    console.error('AI analysis failed:', aiError);
    // Continue without AI analysis
  }
  
  res.status(201).json({
    success: true,
    message: 'Daily mood quiz submitted successfully',
    data: {
      result: moodResult,
      totalScore: totalScore,
      maxPossibleScore: maxPossibleScore,
      percentage: Math.round((totalScore / maxPossibleScore) * 100),
      submittedAt: dailyResponse.submittedAt,
      aiAnalysis: dailyResponse.aiAnalysis
    }
  });
});

// @desc    Get user's mood history
// @route   GET /api/quiz/daily/history
// @access  Private
const getMoodHistory = asyncHandler(async (req, res) => {
  const { days = 30, page = 1, limit = 10 } = req.query;
  
  const options = {
    page: parseInt(page),
    limit: parseInt(limit)
  };
  
  // Get mood history
  const history = await DailyMoodResponse.find({ user: req.user._id })
    .sort({ quizDate: -1 })
    .limit(parseInt(days))
    .select('quizDate totalScore moodResult submittedAt');
  
  // Get paginated detailed history
  const detailedHistory = await DailyMoodResponse.find({ user: req.user._id })
    .sort({ quizDate: -1 })
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit);
  
  const total = await DailyMoodResponse.countDocuments({ user: req.user._id });
  
  // Calculate mood trends
  const moodCounts = history.reduce((acc, response) => {
    const mood = response.moodResult.mood;
    acc[mood] = (acc[mood] || 0) + 1;
    return acc;
  }, {});
  
  const averageScore = history.length > 0 
    ? history.reduce((sum, response) => sum + response.totalScore, 0) / history.length 
    : 0;
  
  res.status(200).json({
    success: true,
    data: {
      history: detailedHistory,
      summary: {
        totalEntries: history.length,
        averageScore: Math.round(averageScore * 100) / 100,
        moodDistribution: moodCounts,
        recentTrend: history.slice(0, 7) // Last 7 days
      },
      pagination: {
        currentPage: options.page,
        totalPages: Math.ceil(total / options.limit),
        total: total,
        count: detailedHistory.length
      }
    }
  });
});

// @desc    Get mood analytics for user
// @route   GET /api/quiz/daily/analytics
// @access  Private
const getMoodAnalytics = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query; // days
  const periodDays = parseInt(period);
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - periodDays);
  const startDateString = startDate.toISOString().split('T')[0];
  
  const responses = await DailyMoodResponse.find({
    user: req.user._id,
    quizDate: { $gte: startDateString }
  }).sort({ quizDate: 1 });
  
  if (responses.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        message: 'No mood data available for the selected period',
        period: periodDays,
        analytics: null
      }
    });
  }
  
  // Calculate analytics
  const scores = responses.map(r => r.totalScore);
  const moods = responses.map(r => r.moodResult.mood);
  
  const analytics = {
    period: periodDays,
    totalEntries: responses.length,
    averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
    highestScore: Math.max(...scores),
    lowestScore: Math.min(...scores),
    moodFrequency: moods.reduce((acc, mood) => {
      acc[mood] = (acc[mood] || 0) + 1;
      return acc;
    }, {}),
    scoreHistory: responses.map(r => ({
      date: r.quizDate,
      score: r.totalScore,
      mood: r.moodResult.mood,
      color: r.moodResult.color
    })),
    trends: {
      improving: false,
      stable: false,
      declining: false
    }
  };
  
  // Calculate trend (simple linear regression)
  if (responses.length >= 3) {
    const recentAvg = scores.slice(-Math.ceil(scores.length / 3)).reduce((a, b) => a + b, 0) / Math.ceil(scores.length / 3);
    const earlierAvg = scores.slice(0, Math.ceil(scores.length / 3)).reduce((a, b) => a + b, 0) / Math.ceil(scores.length / 3);
    
    const difference = recentAvg - earlierAvg;
    if (difference > 1) {
      analytics.trends.improving = true;
    } else if (difference < -1) {
      analytics.trends.declining = true;
    } else {
      analytics.trends.stable = true;
    }
  }
  
  res.status(200).json({
    success: true,
    data: analytics
  });
});

// @desc    Check if user can take today's quiz
// @route   GET /api/quiz/daily/status
// @access  Private
const getDailyQuizStatus = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const hasAlreadyTaken = await DailyMoodResponse.hasUserTakenTodaysQuiz(req.user._id);
  
  let lastResponse = null;
  if (hasAlreadyTaken) {
    lastResponse = await DailyMoodResponse.findOne({ 
      user: req.user._id, 
      quizDate: today 
    }).select('moodResult totalScore submittedAt');
  }
  
  res.status(200).json({
    success: true,
    data: {
      canTakeQuiz: !hasAlreadyTaken,
      hasAlreadyTaken: hasAlreadyTaken,
      today: today,
      lastResponse: lastResponse
    }
  });
});

// Helper function for AI mood analysis (optional)
const generateAIMoodAnalysis = async (answers, questions, moodResult) => {
  try {
    // This would integrate with your AI service (CompanionFrame or similar)
    // For now, return a simple analysis based on the answers
    
    const lowScoreCategories = [];
    const highScoreCategories = [];
    
    answers.forEach((answer, index) => {
      const question = questions[index];
      if (answer.score <= 1) {
        lowScoreCategories.push(question.category);
      } else if (answer.score >= 3) {
        highScoreCategories.push(question.category);
      }
    });
    
    const insights = [];
    const recommendations = [];
    const strengths = [];
    const concernAreas = [];
    
    // Generate insights based on categories
    if (lowScoreCategories.includes('sleep')) {
      concernAreas.push('Sleep quality');
      recommendations.push('Focus on improving sleep hygiene - try to maintain consistent sleep schedule');
    }
    
    if (lowScoreCategories.includes('stress')) {
      concernAreas.push('Stress management');
      recommendations.push('Consider stress-reduction techniques like deep breathing or meditation');
    }
    
    if (highScoreCategories.includes('social')) {
      strengths.push('Strong social connections');
    }
    
    if (highScoreCategories.includes('productivity')) {
      strengths.push('Good productivity levels');
    }
    
    // General insights based on mood
    if (moodResult.mood === 'Excellent' || moodResult.mood === 'Good') {
      insights.push('You\'re maintaining good mental wellness overall');
    } else if (moodResult.mood === 'Low' || moodResult.mood === 'Concerning') {
      insights.push('Consider reaching out for additional support if these feelings persist');
    }
    
    return {
      insights,
      recommendations,
      concernAreas,
      strengths
    };
  } catch (error) {
    console.error('AI analysis generation failed:', error);
    return null;
  }
};

module.exports = {
  getTodaysQuiz,
  submitDailyQuiz,
  getMoodHistory,
  getMoodAnalytics,
  getDailyQuizStatus
};
