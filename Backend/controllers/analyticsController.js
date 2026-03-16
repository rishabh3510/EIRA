const User = require('../models/User');
const Journal = require('../models/Journal');
const { Quiz, QuizResult } = require('../models/Quiz');
const { WellnessGame, UserGameProgress } = require('../models/WellnessGame');
const Group = require('../models/Group');
const Appointment = require('../models/Appointment');
const SupportTicket = require('../models/SupportTicket');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private (counselor/admin)
const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query; // days
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(period));

  const [
    userStats,
    journalStats,
    quizStats,
    gameStats,
    appointmentStats,
    supportStats,
    riskAnalysis
  ] = await Promise.all([
    getUserAnalytics(startDate),
    getJournalAnalytics(startDate),
    getQuizAnalytics(startDate),
    getGameAnalytics(startDate),
    getAppointmentAnalytics(startDate),
    getSupportAnalytics(startDate),
    getRiskAnalysis(startDate)
  ]);

  res.status(200).json({
    success: true,
    data: {
      period: `${period} days`,
      users: userStats,
      journals: journalStats,
      quizzes: quizStats,
      wellnessGames: gameStats,
      appointments: appointmentStats,
      support: supportStats,
      riskAnalysis
    }
  });
});

// @desc    Get user analytics
// @route   GET /api/analytics/users
// @access  Private (counselor/admin)
const getUserAnalytics = asyncHandler(async (startDate = null) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [totalUsers, newUsers, activeUsers, usersByRole] = await Promise.all([
    User.countDocuments({ isActive: true }),
    User.countDocuments({ ...matchStage, isActive: true }),
    User.countDocuments({ 
      isActive: true, 
      lastLogin: { $gte: startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    }),
    User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ])
  ]);

  return {
    total: totalUsers,
    new: newUsers,
    active: activeUsers,
    byRole: usersByRole.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {})
  };
});

// @desc    Get journal analytics
const getJournalAnalytics = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    totalEntries,
    newEntries,
    moodAnalysis,
    riskLevelDistribution
  ] = await Promise.all([
    Journal.countDocuments(),
    Journal.countDocuments(matchStage),
    Journal.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          averageMood: { $avg: '$mood' },
          totalEntries: { $sum: 1 },
          moodDistribution: {
            $push: {
              mood: '$mood',
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
            }
          }
        }
      }
    ]),
    Journal.aggregate([
      { $match: { ...matchStage, 'aiAnalysis.riskLevel': { $exists: true } } },
      { $group: { _id: '$aiAnalysis.riskLevel', count: { $sum: 1 } } }
    ])
  ]);

  return {
    total: totalEntries,
    new: newEntries,
    averageMood: moodAnalysis[0]?.averageMood || 0,
    riskLevels: riskLevelDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    moodTrends: moodAnalysis[0]?.moodDistribution || []
  };
};

// @desc    Get quiz analytics
const getQuizAnalytics = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    totalQuizzes,
    totalResults,
    newResults,
    categoryDistribution,
    averageScores
  ] = await Promise.all([
    Quiz.countDocuments({ isActive: true }),
    QuizResult.countDocuments(),
    QuizResult.countDocuments(matchStage),
    QuizResult.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'quizzes',
          localField: 'quiz',
          foreignField: '_id',
          as: 'quizData'
        }
      },
      { $unwind: '$quizData' },
      { $group: { _id: '$quizData.category', count: { $sum: 1 } } }
    ]),
    QuizResult.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          averageScore: { $avg: '$totalScore' },
          averagePercentage: { $avg: '$percentage' }
        }
      }
    ])
  ]);

  return {
    totalQuizzes,
    totalResults,
    newResults,
    categoryDistribution: categoryDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    averageScore: averageScores[0]?.averageScore || 0,
    averagePercentage: averageScores[0]?.averagePercentage || 0
  };
};

// @desc    Get wellness game analytics
const getGameAnalytics = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    totalGames,
    totalProgress,
    newSessions,
    categoryDistribution,
    engagementStats
  ] = await Promise.all([
    WellnessGame.countDocuments({ isActive: true }),
    UserGameProgress.countDocuments(),
    UserGameProgress.countDocuments({ ...matchStage, lastPlayedAt: { $gte: startDate } }),
    WellnessGame.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]),
    UserGameProgress.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: '$totalSessions' },
          totalDuration: { $sum: '$totalDuration' },
          averageStreak: { $avg: '$currentStreak' }
        }
      }
    ])
  ]);

  return {
    totalGames,
    totalProgress,
    newSessions,
    categoryDistribution: categoryDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    engagement: engagementStats[0] || {
      totalSessions: 0,
      totalDuration: 0,
      averageStreak: 0
    }
  };
};

// @desc    Get appointment analytics
const getAppointmentAnalytics = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    totalAppointments,
    newAppointments,
    statusDistribution,
    completionRate
  ] = await Promise.all([
    Appointment.countDocuments(),
    Appointment.countDocuments(matchStage),
    Appointment.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Appointment.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          completionRate: {
            $multiply: [{ $divide: ['$completed', '$total'] }, 100]
          }
        }
      }
    ])
  ]);

  return {
    total: totalAppointments,
    new: newAppointments,
    statusDistribution: statusDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    completionRate: completionRate[0]?.completionRate || 0
  };
};

// @desc    Get support analytics
const getSupportAnalytics = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    totalTickets,
    newTickets,
    statusDistribution,
    priorityDistribution,
    resolutionStats
  ] = await Promise.all([
    SupportTicket.countDocuments(),
    SupportTicket.countDocuments(matchStage),
    SupportTicket.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    SupportTicket.aggregate([
      { $match: matchStage },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]),
    SupportTicket.aggregate([
      { 
        $match: { 
          ...matchStage, 
          'resolution.resolutionTime': { $exists: true } 
        } 
      },
      {
        $group: {
          _id: null,
          averageResolutionTime: { $avg: '$resolution.resolutionTime' },
          totalResolved: { $sum: 1 }
        }
      }
    ])
  ]);

  return {
    total: totalTickets,
    new: newTickets,
    statusDistribution: statusDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    priorityDistribution: priorityDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    averageResolutionTime: resolutionStats[0]?.averageResolutionTime || 0,
    totalResolved: resolutionStats[0]?.totalResolved || 0
  };
};

// @desc    Get risk analysis
const getRiskAnalysis = async (startDate) => {
  const matchStage = startDate ? { createdAt: { $gte: startDate } } : {};

  const [
    highRiskJournals,
    criticalQuizResults,
    sosAlerts,
    riskTrends
  ] = await Promise.all([
    Journal.countDocuments({
      ...matchStage,
      'aiAnalysis.riskLevel': { $in: ['high', 'critical'] }
    }),
    QuizResult.countDocuments({
      ...matchStage,
      'result.riskLevel': { $in: ['high', 'critical'] }
    }),
    SupportTicket.countDocuments({
      ...matchStage,
      'metadata.sosAlert': true
    }),
    Journal.aggregate([
      { 
        $match: { 
          ...matchStage,
          'aiAnalysis.riskLevel': { $exists: true }
        } 
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            riskLevel: '$aiAnalysis.riskLevel'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ])
  ]);

  return {
    highRiskJournals,
    criticalQuizResults,
    sosAlerts,
    totalHighRisk: highRiskJournals + criticalQuizResults + sosAlerts,
    trends: riskTrends
  };
};

// @desc    Get user engagement metrics
// @route   GET /api/analytics/engagement
// @access  Private (counselor/admin)
const getEngagementMetrics = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(period));

  const engagementData = await User.aggregate([
    { $match: { isActive: true } },
    {
      $lookup: {
        from: 'journals',
        localField: '_id',
        foreignField: 'user',
        as: 'journals',
        pipeline: [
          { $match: { createdAt: { $gte: startDate } } },
          { $count: 'count' }
        ]
      }
    },
    {
      $lookup: {
        from: 'quizresults',
        localField: '_id',
        foreignField: 'user',
        as: 'quizResults',
        pipeline: [
          { $match: { createdAt: { $gte: startDate } } },
          { $count: 'count' }
        ]
      }
    },
    {
      $lookup: {
        from: 'usergameprogresses',
        localField: '_id',
        foreignField: 'user',
        as: 'gameProgress',
        pipeline: [
          { $match: { lastPlayedAt: { $gte: startDate } } },
          { $project: { totalSessions: 1 } }
        ]
      }
    },
    {
      $project: {
        name: 1,
        email: 1,
        loginStreak: 1,
        lastLogin: 1,
        journalCount: { $arrayElemAt: ['$journals.count', 0] },
        quizCount: { $arrayElemAt: ['$quizResults.count', 0] },
        gameSessionCount: { $arrayElemAt: ['$gameProgress.totalSessions', 0] },
        engagementScore: {
          $add: [
            { $ifNull: [{ $arrayElemAt: ['$journals.count', 0] }, 0] },
            { $multiply: [{ $ifNull: [{ $arrayElemAt: ['$quizResults.count', 0] }, 0] }, 2] },
            { $ifNull: [{ $arrayElemAt: ['$gameProgress.totalSessions', 0] }, 0] }
          ]
        }
      }
    },
    { $sort: { engagementScore: -1 } },
    { $limit: 100 }
  ]);

  res.status(200).json({
    success: true,
    data: {
      period: `${period} days`,
      topEngagedUsers: engagementData.slice(0, 10),
      averageEngagement: engagementData.reduce((sum, user) => sum + (user.engagementScore || 0), 0) / engagementData.length,
      totalActiveUsers: engagementData.length
    }
  });
});

// @desc    Export analytics data
// @route   GET /api/analytics/export
// @access  Private (admin only)
const exportAnalytics = asyncHandler(async (req, res) => {
  const { format = 'json', period = '30' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(period));

  const analyticsData = {
    exportDate: new Date(),
    period: `${period} days`,
    users: await getUserAnalytics(startDate),
    journals: await getJournalAnalytics(startDate),
    quizzes: await getQuizAnalytics(startDate),
    wellnessGames: await getGameAnalytics(startDate),
    appointments: await getAppointmentAnalytics(startDate),
    support: await getSupportAnalytics(startDate),
    riskAnalysis: await getRiskAnalysis(startDate)
  };

  if (format === 'json') {
    res.status(200).json({
      success: true,
      data: analyticsData
    });
  } else {
    // For CSV or other formats, you could implement additional formatting here
    res.status(400).json({
      success: false,
      message: 'Only JSON format is currently supported'
    });
  }
});

module.exports = {
  getDashboardAnalytics,
  getEngagementMetrics,
  exportAnalytics
};
