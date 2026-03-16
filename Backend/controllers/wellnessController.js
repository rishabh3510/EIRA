const { WellnessGame, UserGameProgress } = require('../models/WellnessGame');
const { asyncHandler } = require('../middleware/errorHandler');
const { getWellnessActivities } = require('../services/aiService');

// @desc    Get all wellness games
// @route   GET /api/wellness/games
// @access  Private
const getWellnessGames = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    type,
    difficulty,
    search,
    sortBy = 'statistics.totalSessions',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  const query = { isActive: true };

  if (category) query.category = category;
  if (type) query.type = type;
  if (difficulty) query.difficulty = difficulty;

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
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
  };

  const games = await WellnessGame.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate('createdBy', 'name')
    .select('-sessions'); // Exclude sessions for performance

  const total = await WellnessGame.countDocuments(query);

  // Get user progress for each game
  const gamesWithProgress = await Promise.all(games.map(async (game) => {
    const progress = await UserGameProgress.findOne({
      user: req.user._id,
      game: game._id
    });

    return {
      ...game.toObject(),
      userProgress: progress || null
    };
  }));

  res.status(200).json({
    success: true,
    count: games.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: gamesWithProgress
  });
});

// @desc    Get single wellness game
// @route   GET /api/wellness/games/:id
// @access  Private
const getWellnessGame = asyncHandler(async (req, res) => {
  const game = await WellnessGame.findById(req.params.id)
    .populate('createdBy', 'name');

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Wellness game not found'
    });
  }

  if (!game.isActive) {
    return res.status(400).json({
      success: false,
      message: 'This game is no longer available'
    });
  }

  // Get user progress
  const userProgress = await UserGameProgress.findOne({
    user: req.user._id,
    game: game._id
  });

  res.status(200).json({
    success: true,
    data: {
      ...game.toObject(),
      userProgress: userProgress || null
    }
  });
});

// @desc    Create new wellness game
// @route   POST /api/wellness/games
// @access  Private (counselor/admin)
const createWellnessGame = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    type,
    difficulty = 'easy',
    estimatedDuration,
    instructions,
    gameData,
    benefits,
    tags
  } = req.body;

  // Validation
  if (!title || !description || !category || !type || !estimatedDuration) {
    return res.status(400).json({
      success: false,
      message: 'Title, description, category, type, and estimated duration are required'
    });
  }

  if (!instructions || instructions.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Game instructions are required'
    });
  }

  const game = await WellnessGame.create({
    title: title.trim(),
    description: description.trim(),
    category,
    type,
    difficulty,
    estimatedDuration,
    instructions,
    gameData: gameData || {},
    benefits: benefits || [],
    tags: tags || [],
    createdBy: req.user._id
  });

  await game.populate('createdBy', 'name');

  res.status(201).json({
    success: true,
    message: 'Wellness game created successfully',
    data: game
  });
});

// @desc    Update wellness game
// @route   PUT /api/wellness/games/:id
// @access  Private (creator/admin)
const updateWellnessGame = asyncHandler(async (req, res) => {
  const game = await WellnessGame.findById(req.params.id);

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Wellness game not found'
    });
  }

  // Check ownership
  if (game.createdBy.toString() !== req.user._id.toString() && 
      !['admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only game creator or admin can update.'
    });
  }

  const allowedFields = [
    'title', 'description', 'category', 'type', 'difficulty',
    'estimatedDuration', 'instructions', 'gameData', 'benefits', 'tags', 'isActive'
  ];

  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      game[field] = req.body[field];
    }
  });

  await game.save();
  await game.populate('createdBy', 'name');

  res.status(200).json({
    success: true,
    message: 'Wellness game updated successfully',
    data: game
  });
});

// @desc    Delete wellness game
// @route   DELETE /api/wellness/games/:id
// @access  Private (creator/admin)
const deleteWellnessGame = asyncHandler(async (req, res) => {
  const game = await WellnessGame.findById(req.params.id);

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Wellness game not found'
    });
  }

  // Check ownership
  if (game.createdBy.toString() !== req.user._id.toString() && 
      !['admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only game creator or admin can delete.'
    });
  }

  await game.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Wellness game deleted successfully'
  });
});

// @desc    Start game session
// @route   POST /api/wellness/games/:id/start
// @access  Private
const startGameSession = asyncHandler(async (req, res) => {
  const { moodBefore } = req.body;

  const game = await WellnessGame.findById(req.params.id);

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Wellness game not found'
    });
  }

  if (!game.isActive) {
    return res.status(400).json({
      success: false,
      message: 'This game is no longer available'
    });
  }

  // Validate mood rating
  if (moodBefore && (moodBefore < 1 || moodBefore > 10)) {
    return res.status(400).json({
      success: false,
      message: 'Mood rating must be between 1 and 10'
    });
  }

  // Create session ID for tracking
  const sessionId = new Date().getTime().toString();

  res.status(200).json({
    success: true,
    data: {
      sessionId,
      game: {
        id: game._id,
        title: game.title,
        instructions: game.instructions,
        gameData: game.gameData,
        estimatedDuration: game.estimatedDuration
      },
      startTime: new Date(),
      moodBefore: moodBefore || null
    }
  });
});

// @desc    Complete game session
// @route   POST /api/wellness/games/:id/complete
// @access  Private
const completeGameSession = asyncHandler(async (req, res) => {
  const {
    sessionId,
    score = 0,
    duration,
    moodBefore,
    moodAfter,
    feedback
  } = req.body;

  if (!duration) {
    return res.status(400).json({
      success: false,
      message: 'Session duration is required'
    });
  }

  const game = await WellnessGame.findById(req.params.id);

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Wellness game not found'
    });
  }

  // Validate mood ratings
  if (moodBefore && (moodBefore < 1 || moodBefore > 10)) {
    return res.status(400).json({
      success: false,
      message: 'Mood before rating must be between 1 and 10'
    });
  }

  if (moodAfter && (moodAfter < 1 || moodAfter > 10)) {
    return res.status(400).json({
      success: false,
      message: 'Mood after rating must be between 1 and 10'
    });
  }

  // Create session data
  const sessionData = {
    user: req.user._id,
    score: parseInt(score),
    duration: parseInt(duration),
    moodBefore: moodBefore || null,
    moodAfter: moodAfter || null,
    feedback: feedback?.trim() || '',
    completedAt: new Date()
  };

  // Add session to game
  await game.addSession(sessionData);

  // Update or create user progress
  let userProgress = await UserGameProgress.findOne({
    user: req.user._id,
    game: game._id
  });

  if (!userProgress) {
    userProgress = new UserGameProgress({
      user: req.user._id,
      game: game._id
    });
  }

  // Update progress stats
  userProgress.totalSessions += 1;
  userProgress.totalDuration += parseInt(duration);
  userProgress.lastPlayedAt = new Date();

  if (score > userProgress.bestScore) {
    userProgress.bestScore = score;
  }

  // Calculate average score
  userProgress.averageScore = Math.round(
    ((userProgress.averageScore * (userProgress.totalSessions - 1)) + score) / userProgress.totalSessions * 100
  ) / 100;

  // Update streak
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (userProgress.lastPlayedAt && userProgress.lastPlayedAt >= yesterday) {
    userProgress.currentStreak += 1;
  } else {
    userProgress.currentStreak = 1;
  }

  if (userProgress.currentStreak > userProgress.longestStreak) {
    userProgress.longestStreak = userProgress.currentStreak;
  }

  // Check for achievements
  const newAchievements = userProgress.checkAchievements();

  await userProgress.save();

  // Calculate mood improvement
  let moodImprovement = null;
  if (moodBefore && moodAfter) {
    moodImprovement = moodAfter - moodBefore;
  }

  res.status(200).json({
    success: true,
    message: 'Game session completed successfully',
    data: {
      sessionId,
      score,
      duration,
      moodImprovement,
      newAchievements,
      userProgress: {
        totalSessions: userProgress.totalSessions,
        currentStreak: userProgress.currentStreak,
        bestScore: userProgress.bestScore,
        averageScore: userProgress.averageScore
      }
    }
  });
});

// @desc    Get user's game progress
// @route   GET /api/wellness/progress
// @access  Private
const getUserProgress = asyncHandler(async (req, res) => {
  const progress = await UserGameProgress.find({ user: req.user._id })
    .populate('game', 'title category type difficulty estimatedDuration')
    .sort({ lastPlayedAt: -1 });

  // Calculate overall stats
  const overallStats = {
    totalGamesPlayed: progress.length,
    totalSessions: progress.reduce((sum, p) => sum + p.totalSessions, 0),
    totalDuration: progress.reduce((sum, p) => sum + p.totalDuration, 0),
    longestStreak: Math.max(...progress.map(p => p.longestStreak), 0),
    totalAchievements: progress.reduce((sum, p) => sum + p.achievements.length, 0)
  };

  res.status(200).json({
    success: true,
    data: {
      overallStats,
      gameProgress: progress
    }
  });
});

// @desc    Get popular games
// @route   GET /api/wellness/games/popular
// @access  Private
const getPopularGames = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const games = await WellnessGame.getPopularGames(parseInt(limit));

  res.status(200).json({
    success: true,
    data: games
  });
});

// @desc    Get recommended games
// @route   GET /api/wellness/games/recommended
// @access  Private
const getRecommendedGames = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;

  const games = await WellnessGame.getRecommendedGames(req.user._id, parseInt(limit));

  res.status(200).json({
    success: true,
    data: games
  });
});

// @desc    Get AI wellness activities
// @route   GET /api/wellness/activities
// @access  Private
const getAIWellnessActivities = asyncHandler(async (req, res) => {
  const { mood, preferences } = req.query;

  if (!mood) {
    return res.status(400).json({
      success: false,
      message: 'Current mood rating is required'
    });
  }

  try {
    const activities = await getWellnessActivities(
      parseInt(mood),
      preferences ? JSON.parse(preferences) : {}
    );

    res.status(200).json({
      success: true,
      data: activities
    });
  } catch (error) {
    console.error('AI wellness activities error:', error);
    
    // Fallback activities
    const fallbackActivities = [
      {
        title: "Deep Breathing Exercise",
        description: "Practice 4-7-8 breathing technique for relaxation",
        duration: "5 minutes",
        difficulty: "easy",
        category: "relaxation"
      },
      {
        title: "Gratitude Journaling",
        description: "Write down 3 things you're grateful for today",
        duration: "10 minutes",
        difficulty: "easy",
        category: "mental"
      },
      {
        title: "Mindful Walking",
        description: "Take a slow, mindful walk focusing on your surroundings",
        duration: "15 minutes",
        difficulty: "easy",
        category: "physical"
      }
    ];

    res.status(200).json({
      success: true,
      data: fallbackActivities,
      message: 'Using fallback activities due to AI service unavailability'
    });
  }
});

// @desc    Get wellness categories
// @route   GET /api/wellness/categories
// @access  Public
const getWellnessCategories = asyncHandler(async (req, res) => {
  const categories = [
    {
      value: 'mindfulness',
      label: 'Mindfulness',
      description: 'Present moment awareness and meditation practices'
    },
    {
      value: 'breathing',
      label: 'Breathing Exercises',
      description: 'Breathing techniques for relaxation and focus'
    },
    {
      value: 'meditation',
      label: 'Meditation',
      description: 'Guided meditation and contemplative practices'
    },
    {
      value: 'cognitive',
      label: 'Cognitive Training',
      description: 'Mental exercises to improve cognitive function'
    },
    {
      value: 'relaxation',
      label: 'Relaxation',
      description: 'Techniques to reduce stress and promote calm'
    },
    {
      value: 'focus',
      label: 'Focus & Concentration',
      description: 'Activities to improve attention and concentration'
    },
    {
      value: 'gratitude',
      label: 'Gratitude Practice',
      description: 'Exercises to cultivate gratitude and positivity'
    },
    {
      value: 'mood-boost',
      label: 'Mood Boosting',
      description: 'Activities designed to improve mood and energy'
    }
  ];

  res.status(200).json({
    success: true,
    data: categories
  });
});

module.exports = {
  getWellnessGames,
  getWellnessGame,
  createWellnessGame,
  updateWellnessGame,
  deleteWellnessGame,
  startGameSession,
  completeGameSession,
  getUserProgress,
  getPopularGames,
  getRecommendedGames,
  getAIWellnessActivities,
  getWellnessCategories
};
