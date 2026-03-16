const { Quiz, QuizResult } = require('../models/Quiz');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateQuizFeedback } = require('../services/aiService');

// @desc    Get all quizzes
// @route   GET /api/quiz
// @access  Private
const getQuizzes = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    type,
    difficulty,
    search
  } = req.query;

  // Build query
  const query = { isActive: true };

  if (category) query.category = category;
  if (type) query.type = type;
  if (difficulty) query.difficulty = difficulty;

  // Only show public quizzes or quizzes created by user
  if (req.user.role !== 'admin' && req.user.role !== 'counselor') {
    query.$or = [
      { isPublic: true },
      { createdBy: req.user._id }
    ];
  }

  // Search in title and description
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 }
  };

  const quizzes = await Quiz.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('createdBy', 'name')
    .select('-questions.correctAnswer'); // Hide correct answers

  const total = await Quiz.countDocuments(query);

  res.status(200).json({
    success: true,
    count: quizzes.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: quizzes
  });
});

// @desc    Get single quiz
// @route   GET /api/quiz/:id
// @access  Private
const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id)
    .populate('createdBy', 'name');

  if (!quiz) {
    return res.status(404).json({
      success: false,
      message: 'Quiz not found'
    });
  }

  // Check access permissions
  if (!quiz.isPublic && quiz.createdBy._id.toString() !== req.user._id.toString() && 
      !['admin', 'counselor'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this private quiz'
    });
  }

  // Remove correct answers for non-creators
  if (quiz.createdBy._id.toString() !== req.user._id.toString() && 
      !['admin', 'counselor'].includes(req.user.role)) {
    quiz.questions.forEach(question => {
      question.correctAnswer = undefined;
    });
  }

  res.status(200).json({
    success: true,
    data: quiz
  });
});

// @desc    Create new quiz
// @route   POST /api/quiz
// @access  Private (counselor/admin)
const createQuiz = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    type,
    questions,
    scoringSystem = 'sum',
    resultRanges,
    duration = 10,
    difficulty = 'medium',
    isPublic = true
  } = req.body;

  // Validation
  if (!title || !category || !type || !questions || questions.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Title, category, type, and questions are required'
    });
  }

  // Validate questions
  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    if (!question.question || !question.type) {
      return res.status(400).json({
        success: false,
        message: `Question ${i + 1} is missing required fields`
      });
    }

    if (question.type === 'multiple-choice' && (!question.options || question.options.length < 2)) {
      return res.status(400).json({
        success: false,
        message: `Question ${i + 1} must have at least 2 options for multiple choice`
      });
    }
  }

  const quiz = await Quiz.create({
    title: title.trim(),
    description: description?.trim() || '',
    category,
    type,
    questions,
    scoringSystem,
    resultRanges: resultRanges || [],
    duration,
    difficulty,
    isPublic,
    createdBy: req.user._id
  });

  await quiz.populate('createdBy', 'name');

  res.status(201).json({
    success: true,
    message: 'Quiz created successfully',
    data: quiz
  });
});

// @desc    Update quiz
// @route   PUT /api/quiz/:id
// @access  Private (creator/admin)
const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);

  if (!quiz) {
    return res.status(404).json({
      success: false,
      message: 'Quiz not found'
    });
  }

  // Check ownership
  if (quiz.createdBy.toString() !== req.user._id.toString() && 
      !['admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only quiz creator or admin can update.'
    });
  }

  const allowedFields = [
    'title', 'description', 'questions', 'resultRanges', 
    'duration', 'difficulty', 'isPublic', 'isActive'
  ];

  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      quiz[field] = req.body[field];
    }
  });

  await quiz.save();
  await quiz.populate('createdBy', 'name');

  res.status(200).json({
    success: true,
    message: 'Quiz updated successfully',
    data: quiz
  });
});

// @desc    Delete quiz
// @route   DELETE /api/quiz/:id
// @access  Private (creator/admin)
const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);

  if (!quiz) {
    return res.status(404).json({
      success: false,
      message: 'Quiz not found'
    });
  }

  // Check ownership
  if (quiz.createdBy.toString() !== req.user._id.toString() && 
      !['admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only quiz creator or admin can delete.'
    });
  }

  await quiz.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Quiz deleted successfully'
  });
});

// @desc    Submit quiz answers
// @route   POST /api/quiz/:id/submit
// @access  Private
const submitQuiz = asyncHandler(async (req, res) => {
  const { answers, timeStarted } = req.body;

  if (!answers || !Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Quiz answers are required'
    });
  }

  const quiz = await Quiz.findById(req.params.id);

  if (!quiz) {
    return res.status(404).json({
      success: false,
      message: 'Quiz not found'
    });
  }

  if (!quiz.isActive) {
    return res.status(400).json({
      success: false,
      message: 'This quiz is no longer active'
    });
  }

  // Calculate score
  let totalScore = 0;
  const processedAnswers = [];

  answers.forEach(answer => {
    const question = quiz.questions.id(answer.questionId);
    if (question) {
      let score = 0;

      if (question.type === 'multiple-choice') {
        const selectedOption = question.options.find(opt => opt.text === answer.answer);
        score = selectedOption ? (selectedOption.score || 0) : 0;
      } else if (question.type === 'rating') {
        score = parseInt(answer.answer) || 0;
      } else if (question.type === 'yes-no') {
        score = answer.answer === 'yes' ? 1 : 0;
      }

      // Apply question weight
      score *= (question.weight || 1);
      totalScore += score;

      processedAnswers.push({
        questionId: answer.questionId,
        answer: answer.answer,
        score,
        timeSpent: answer.timeSpent || 0
      });
    }
  });

  // Calculate result using quiz method
  const result = quiz.calculateResult(processedAnswers);

  // Calculate duration
  const timeCompleted = new Date();
  const startTime = timeStarted ? new Date(timeStarted) : timeCompleted;
  const duration = Math.floor((timeCompleted - startTime) / 1000);

  // Create quiz result
  const quizResult = await QuizResult.create({
    user: req.user._id,
    quiz: quiz._id,
    answers: processedAnswers,
    totalScore,
    percentage: result.percentage,
    result: result.result,
    timeStarted: startTime,
    timeCompleted,
    duration,
    isCompleted: true
  });

  // Generate AI feedback
  try {
    const aiFeedback = await generateQuizFeedback(
      quiz.type,
      totalScore,
      processedAnswers,
      quiz
    );
    
    quizResult.aiAnalysis = aiFeedback;
    await quizResult.save();
  } catch (aiError) {
    console.error('AI feedback generation failed:', aiError);
    // Continue without AI feedback
  }

  await quizResult.populate('quiz', 'title category type');

  res.status(201).json({
    success: true,
    message: 'Quiz submitted successfully',
    data: {
      result: quizResult,
      recommendations: result.result.recommendations || [],
      riskLevel: result.result.riskLevel || 'low'
    }
  });
});

// @desc    Get user's quiz results
// @route   GET /api/quiz/results
// @access  Private
const getQuizResults = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    quizId
  } = req.query;

  const query = { user: req.user._id };
  
  if (quizId) query.quiz = quizId;

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 }
  };

  let results = await QuizResult.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('quiz', 'title category type difficulty');

  // Filter by category if specified
  if (category) {
    results = results.filter(result => result.quiz.category === category);
  }

  const total = await QuizResult.countDocuments(query);

  res.status(200).json({
    success: true,
    count: results.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: results
  });
});

// @desc    Get single quiz result
// @route   GET /api/quiz/results/:id
// @access  Private
const getQuizResult = asyncHandler(async (req, res) => {
  const result = await QuizResult.findById(req.params.id)
    .populate('user', 'name email')
    .populate('quiz', 'title category type questions resultRanges');

  if (!result) {
    return res.status(404).json({
      success: false,
      message: 'Quiz result not found'
    });
  }

  // Check ownership or counselor access
  if (result.user._id.toString() !== req.user._id.toString() && 
      !['counselor', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  res.status(200).json({
    success: true,
    data: result
  });
});

// @desc    Share quiz result with counselor
// @route   PUT /api/quiz/results/:id/share
// @access  Private
const shareQuizResult = asyncHandler(async (req, res) => {
  const result = await QuizResult.findById(req.params.id);

  if (!result) {
    return res.status(404).json({
      success: false,
      message: 'Quiz result not found'
    });
  }

  // Check ownership
  if (result.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  result.sharedWithCounselor = true;
  await result.save();

  res.status(200).json({
    success: true,
    message: 'Quiz result shared with counselor successfully'
  });
});

// @desc    Get quiz categories
// @route   GET /api/quiz/categories
// @access  Public
const getQuizCategories = asyncHandler(async (req, res) => {
  const categories = [
    {
      value: 'mental-health-assessment',
      label: 'Mental Health Assessment',
      description: 'Comprehensive mental health evaluations'
    },
    {
      value: 'anxiety',
      label: 'Anxiety Assessment',
      description: 'Anxiety levels and coping strategies'
    },
    {
      value: 'depression',
      label: 'Depression Screening',
      description: 'Depression symptoms and mood evaluation'
    },
    {
      value: 'stress',
      label: 'Stress Management',
      description: 'Stress levels and management techniques'
    },
    {
      value: 'wellness',
      label: 'Wellness Check',
      description: 'Overall wellness and lifestyle assessment'
    },
    {
      value: 'knowledge',
      label: 'Mental Health Knowledge',
      description: 'Educational quizzes about mental health'
    },
    {
      value: 'personality',
      label: 'Personality Assessment',
      description: 'Personality traits and characteristics'
    }
  ];

  res.status(200).json({
    success: true,
    data: categories
  });
});

module.exports = {
  getQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
  getQuizResults,
  getQuizResult,
  shareQuizResult,
  getQuizCategories
};
