const Journal = require('../models/Journal');
const { asyncHandler } = require('../middleware/errorHandler');
const { analyzeJournalEntry, generateJournalPrompts } = require('../services/aiService');
const { generatePDF } = require('../utils/pdfGenerator');

// @desc    Get all journal entries for user
// @route   GET /api/journal
// @access  Private
const getJournalEntries = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    mood,
    tags,
    dateFrom,
    dateTo,
    search
  } = req.query;

  // Build query
  const query = { user: req.user._id };

  // Filter by mood range
  if (mood) {
    const moodRange = mood.split('-');
    if (moodRange.length === 2) {
      query.mood = { $gte: parseInt(moodRange[0]), $lte: parseInt(moodRange[1]) };
    } else {
      query.mood = parseInt(mood);
    }
  }

  // Filter by tags
  if (tags) {
    const tagArray = tags.split(',').map(tag => tag.trim());
    query.tags = { $in: tagArray };
  }

  // Filter by date range
  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) query.createdAt.$lte = new Date(dateTo);
  }

  // Search in title and content
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } }
    ];
  }

  // Execute query with pagination
  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 },
    populate: {
      path: 'user',
      select: 'name avatar'
    }
  };

  const journals = await Journal.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .populate(options.populate);

  const total = await Journal.countDocuments(query);

  res.status(200).json({
    success: true,
    count: journals.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: journals
  });
});

// @desc    Get single journal entry
// @route   GET /api/journal/:id
// @access  Private
const getJournalEntry = asyncHandler(async (req, res) => {
  const journal = await Journal.findById(req.params.id).populate('user', 'name avatar');

  if (!journal) {
    return res.status(404).json({
      success: false,
      message: 'Journal entry not found'
    });
  }

  // Check ownership or counselor access
  if (journal.user._id.toString() !== req.user._id.toString() && 
      !['counselor', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Increment view count if not owner
  if (journal.user._id.toString() !== req.user._id.toString()) {
    journal.viewCount += 1;
    await journal.save();
  }

  res.status(200).json({
    success: true,
    data: journal
  });
});

// @desc    Create new journal entry
// @route   POST /api/journal
// @access  Private
const createJournalEntry = asyncHandler(async (req, res) => {
  const { title, content, mood, tags, isSharedWithCounselor } = req.body;

  // Validation
  if (!content || !mood) {
    return res.status(400).json({
      success: false,
      message: 'Content and mood are required'
    });
  }

  if (mood < 1 || mood > 10) {
    return res.status(400).json({
      success: false,
      message: 'Mood must be between 1 and 10'
    });
  }

  // Create journal entry
  const journalData = {
    user: req.user._id,
    title: title?.trim() || '',
    content: content.trim(),
    mood: parseInt(mood),
    tags: tags ? tags.map(tag => tag.trim()).filter(tag => tag) : [],
    isSharedWithCounselor: isSharedWithCounselor || false
  };

  if (journalData.isSharedWithCounselor) {
    journalData.sharedAt = new Date();
  }

  const journal = await Journal.create(journalData);

  // Analyze with AI in background
  try {
    const analysis = await analyzeJournalEntry(content, mood);
    
    journal.aiAnalysis = {
      sentiment: analysis.sentiment,
      emotionalState: analysis.emotionalState,
      riskLevel: analysis.riskLevel,
      suggestions: analysis.suggestions,
      keyWords: analysis.keyWords,
      analyzedAt: new Date()
    };

    await journal.save();

    // If high risk, notify counselors (implement notification service)
    if (analysis.riskLevel === 'high' || analysis.riskLevel === 'critical') {
      // TODO: Implement counselor notification
      console.log(`High risk journal entry detected for user ${req.user._id}`);
    }
  } catch (aiError) {
    console.error('AI analysis failed:', aiError);
    // Continue without AI analysis
  }

  await journal.populate('user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Journal entry created successfully',
    data: journal
  });
});

// @desc    Update journal entry
// @route   PUT /api/journal/:id
// @access  Private
const updateJournalEntry = asyncHandler(async (req, res) => {
  let journal = await Journal.findById(req.params.id);

  if (!journal) {
    return res.status(404).json({
      success: false,
      message: 'Journal entry not found'
    });
  }

  // Check ownership
  if (journal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const { title, content, mood, tags, isSharedWithCounselor } = req.body;

  // Update fields
  if (title !== undefined) journal.title = title.trim();
  if (content !== undefined) journal.content = content.trim();
  if (mood !== undefined) {
    if (mood < 1 || mood > 10) {
      return res.status(400).json({
        success: false,
        message: 'Mood must be between 1 and 10'
      });
    }
    journal.mood = parseInt(mood);
  }
  if (tags !== undefined) {
    journal.tags = tags.map(tag => tag.trim()).filter(tag => tag);
  }
  if (isSharedWithCounselor !== undefined) {
    journal.isSharedWithCounselor = isSharedWithCounselor;
    if (isSharedWithCounselor && !journal.sharedAt) {
      journal.sharedAt = new Date();
    }
  }

  // Re-analyze if content or mood changed
  if (content !== undefined || mood !== undefined) {
    try {
      const analysis = await analyzeJournalEntry(
        journal.content, 
        journal.mood
      );
      
      journal.aiAnalysis = {
        sentiment: analysis.sentiment,
        emotionalState: analysis.emotionalState,
        riskLevel: analysis.riskLevel,
        suggestions: analysis.suggestions,
        keyWords: analysis.keyWords,
        analyzedAt: new Date()
      };
    } catch (aiError) {
      console.error('AI re-analysis failed:', aiError);
    }
  }

  await journal.save();
  await journal.populate('user', 'name avatar');

  res.status(200).json({
    success: true,
    message: 'Journal entry updated successfully',
    data: journal
  });
});

// @desc    Delete journal entry
// @route   DELETE /api/journal/:id
// @access  Private
const deleteJournalEntry = asyncHandler(async (req, res) => {
  const journal = await Journal.findById(req.params.id);

  if (!journal) {
    return res.status(404).json({
      success: false,
      message: 'Journal entry not found'
    });
  }

  // Check ownership
  if (journal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  await journal.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Journal entry deleted successfully'
  });
});

// @desc    Get mood statistics
// @route   GET /api/journal/stats/mood
// @access  Private
const getMoodStats = asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  
  const stats = await Journal.getMoodStats(req.user._id, parseInt(days));
  
  // Get mood trends over time
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));
  
  const trendData = await Journal.aggregate([
    {
      $match: {
        user: req.user._id,
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
        },
        averageMood: { $avg: "$mood" },
        entryCount: { $sum: 1 }
      }
    },
    {
      $sort: { _id: 1 }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      summary: stats[0] || { averageMood: 0, totalEntries: 0, moodDistribution: [] },
      trends: trendData
    }
  });
});

// @desc    Get AI journal prompts
// @route   GET /api/journal/prompts
// @access  Private
const getJournalPrompts = asyncHandler(async (req, res) => {
  const { mood, category = 'general' } = req.query;

  try {
    const prompts = await generateJournalPrompts(category, mood);
    
    res.status(200).json({
      success: true,
      data: prompts
    });
  } catch (error) {
    console.error('Failed to generate prompts:', error);
    
    // Fallback prompts
    const fallbackPrompts = [
      "How are you feeling today and why?",
      "What's one thing you're grateful for right now?",
      "Describe a challenge you faced today and how you handled it.",
      "What would you like to achieve tomorrow?",
      "Write about a moment that made you smile today."
    ];
    
    res.status(200).json({
      success: true,
      data: fallbackPrompts,
      message: 'Using fallback prompts due to AI service unavailability'
    });
  }
});

// @desc    Share journal with counselor
// @route   PUT /api/journal/:id/share
// @access  Private
const shareWithCounselor = asyncHandler(async (req, res) => {
  const journal = await Journal.findById(req.params.id);

  if (!journal) {
    return res.status(404).json({
      success: false,
      message: 'Journal entry not found'
    });
  }

  // Check ownership
  if (journal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  journal.isSharedWithCounselor = true;
  journal.sharedAt = new Date();
  await journal.save();

  res.status(200).json({
    success: true,
    message: 'Journal entry shared with counselor successfully',
    data: journal
  });
});

// @desc    Export journal as PDF
// @route   GET /api/journal/export
// @access  Private
const exportJournal = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo, format = 'pdf' } = req.query;

  // Build query
  const query = { user: req.user._id };
  
  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) query.createdAt.$lte = new Date(dateTo);
  }

  const journals = await Journal.find(query)
    .sort({ createdAt: -1 })
    .populate('user', 'name email');

  if (journals.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'No journal entries found for the specified period'
    });
  }

  try {
    const pdfBuffer = await generatePDF(journals, req.user);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="journal-export-${Date.now()}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF generation failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate PDF export'
    });
  }
});

module.exports = {
  getJournalEntries,
  getJournalEntry,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  getMoodStats,
  getJournalPrompts,
  shareWithCounselor,
  exportJournal
};
