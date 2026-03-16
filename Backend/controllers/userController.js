const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadToCloudinary } = require('../utils/cloudinary');
const { validateEmail, validatePassword } = require('../utils/validation');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const {
    name,
    email,
    phone,
    dateOfBirth,
    gender,
    university,
    course,
    year,
    emergencyContact,
    mentalHealthHistory,
    preferences
  } = req.body;

  // Validate email if provided
  if (email && email !== user.email) {
    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email'
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser && existingUser._id.toString() !== user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    user.email = email.toLowerCase();
    user.isEmailVerified = false; // Require re-verification for new email
  }

  // Update fields
  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = phone;
  if (dateOfBirth) user.dateOfBirth = new Date(dateOfBirth);
  if (gender) user.gender = gender;
  if (university !== undefined) user.university = university;
  if (course !== undefined) user.course = course;
  if (year !== undefined) user.year = year;

  // Update emergency contact
  if (emergencyContact) {
    user.emergencyContact = {
      name: emergencyContact.name || user.emergencyContact?.name,
      phone: emergencyContact.phone || user.emergencyContact?.phone,
      relationship: emergencyContact.relationship || user.emergencyContact?.relationship
    };
  }

  // Update mental health history
  if (mentalHealthHistory) {
    user.mentalHealthHistory = {
      hasPreviousTherapy: mentalHealthHistory.hasPreviousTherapy !== undefined 
        ? mentalHealthHistory.hasPreviousTherapy 
        : user.mentalHealthHistory?.hasPreviousTherapy,
      currentMedications: mentalHealthHistory.currentMedications || user.mentalHealthHistory?.currentMedications || [],
      allergies: mentalHealthHistory.allergies || user.mentalHealthHistory?.allergies || [],
      emergencyTriggers: mentalHealthHistory.emergencyTriggers || user.mentalHealthHistory?.emergencyTriggers || []
    };
  }

  // Update preferences
  if (preferences) {
    user.preferences = {
      language: preferences.language || user.preferences?.language || 'English',
      notifications: {
        email: preferences.notifications?.email !== undefined 
          ? preferences.notifications.email 
          : user.preferences?.notifications?.email !== undefined 
            ? user.preferences.notifications.email 
            : true,
        push: preferences.notifications?.push !== undefined 
          ? preferences.notifications.push 
          : user.preferences?.notifications?.push !== undefined 
            ? user.preferences.notifications.push 
            : true,
        journalReminders: preferences.notifications?.journalReminders !== undefined 
          ? preferences.notifications.journalReminders 
          : user.preferences?.notifications?.journalReminders !== undefined 
            ? user.preferences.notifications.journalReminders 
            : true,
        appointmentReminders: preferences.notifications?.appointmentReminders !== undefined 
          ? preferences.notifications.appointmentReminders 
          : user.preferences?.notifications?.appointmentReminders !== undefined 
            ? user.preferences.notifications.appointmentReminders 
            : true
      },
      privacy: {
        profileVisibility: preferences.privacy?.profileVisibility || user.preferences?.privacy?.profileVisibility || 'private',
        shareJournalWithCounselor: preferences.privacy?.shareJournalWithCounselor !== undefined 
          ? preferences.privacy.shareJournalWithCounselor 
          : user.preferences?.privacy?.shareJournalWithCounselor !== undefined 
            ? user.preferences.privacy.shareJournalWithCounselor 
            : false
      }
    };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: user
  });
});

// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password and new password are required'
    });
  }

  if (!validatePassword(newPassword)) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 6 characters long'
    });
  }

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Check current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Current password is incorrect'
    });
  }

  // Update password
  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

// @desc    Upload avatar
// @route   POST /api/users/avatar
// @access  Private
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please upload an image file'
    });
  }

  try {
    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'eira/avatars',
      width: 200,
      height: 200,
      crop: 'fill',
      gravity: 'face'
    });

    // Update user avatar
    const user = await User.findById(req.user._id);
    user.avatar = result.secure_url;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        avatar: result.secure_url
      }
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload avatar'
    });
  }
});

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
const deleteAccount = asyncHandler(async (req, res) => {
  const { password, confirmDelete } = req.body;

  if (!password || confirmDelete !== 'DELETE') {
    return res.status(400).json({
      success: false,
      message: 'Password and confirmation are required to delete account'
    });
  }

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Password is incorrect'
    });
  }

  // Soft delete - deactivate account instead of permanent deletion
  user.isActive = false;
  user.email = `deleted_${Date.now()}_${user.email}`; // Prevent email conflicts
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Account deactivated successfully'
  });
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
const getUserStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Get various statistics (you'll need to import the models)
  const Journal = require('../models/Journal');
  const { QuizResult } = require('../models/Quiz');
  const { UserGameProgress } = require('../models/WellnessGame');
  const Group = require('../models/Group');

  const [
    journalCount,
    quizCount,
    gameProgress,
    groupCount,
    recentMoodData
  ] = await Promise.all([
    Journal.countDocuments({ user: userId }),
    QuizResult.countDocuments({ user: userId }),
    UserGameProgress.find({ user: userId }),
    Group.countDocuments({ 'members.user': userId, 'members.isActive': true }),
    Journal.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select('mood createdAt')
  ]);

  // Calculate wellness game stats
  const gameStats = {
    totalGamesPlayed: gameProgress.length,
    totalSessions: gameProgress.reduce((sum, p) => sum + p.totalSessions, 0),
    totalDuration: gameProgress.reduce((sum, p) => sum + p.totalDuration, 0),
    longestStreak: Math.max(...gameProgress.map(p => p.longestStreak), 0),
    totalAchievements: gameProgress.reduce((sum, p) => sum + p.achievements.length, 0)
  };

  // Calculate mood trends
  const moodTrends = recentMoodData.map(entry => ({
    date: entry.createdAt.toISOString().split('T')[0],
    mood: entry.mood
  }));

  const averageMood = recentMoodData.length > 0
    ? Math.round(recentMoodData.reduce((sum, entry) => sum + entry.mood, 0) / recentMoodData.length * 100) / 100
    : 0;

  res.status(200).json({
    success: true,
    data: {
      overview: {
        journalEntries: journalCount,
        quizzesCompleted: quizCount,
        groupsJoined: groupCount,
        averageMood,
        loginStreak: req.user.loginStreak,
        totalLogins: req.user.totalLogins
      },
      wellnessGames: gameStats,
      moodTrends,
      accountInfo: {
        memberSince: req.user.createdAt,
        lastLogin: req.user.lastLogin,
        emailVerified: req.user.isEmailVerified
      }
    }
  });
});

// @desc    Get all users (admin only)
// @route   GET /api/users
// @access  Private (admin)
const getUsers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    role,
    isActive,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
  };

  const users = await User.find(query)
    .sort(options.sort)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .select('-password');

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    count: users.length,
    total,
    totalPages: Math.ceil(total / options.limit),
    currentPage: options.page,
    data: users
  });
});

// @desc    Get single user (admin/counselor)
// @route   GET /api/users/:id
// @access  Private (admin/counselor)
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user role (admin only)
// @route   PUT /api/users/:id/role
// @access  Private (admin)
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!role || !['user', 'counselor', 'admin'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Valid role is required (user, counselor, admin)'
    });
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  user.role = role;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User role updated successfully',
    data: user
  });
});

// @desc    Deactivate user (admin only)
// @route   PUT /api/users/:id/deactivate
// @access  Private (admin)
const deactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully'
  });
});

// @desc    Reactivate user (admin only)
// @route   PUT /api/users/:id/reactivate
// @access  Private (admin)
const reactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  user.isActive = true;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User reactivated successfully'
  });
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  changePassword,
  uploadAvatar,
  deleteAccount,
  getUserStats,
  getUsers,
  getUser,
  updateUserRole,
  deactivateUser,
  reactivateUser
};
