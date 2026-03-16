const express = require('express');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(authorize('admin'));

// Admin dashboard endpoint
router.get('/dashboard', async (req, res) => {
  try {
    const User = require('../models/User');
    const Journal = require('../models/Journal');
    const { Quiz, QuizResult } = require('../models/Quiz');
    const Group = require('../models/Group');
    const Appointment = require('../models/Appointment');
    const SupportTicket = require('../models/SupportTicket');

    // Get basic counts
    const [
      totalUsers,
      totalCounselors,
      totalJournals,
      totalQuizzes,
      totalGroups,
      totalAppointments,
      totalTickets,
      activeUsers
    ] = await Promise.all([
      User.countDocuments({ role: 'user', isActive: true }),
      User.countDocuments({ role: 'counselor', isActive: true }),
      Journal.countDocuments(),
      Quiz.countDocuments({ isActive: true }),
      Group.countDocuments({ isActive: true }),
      Appointment.countDocuments(),
      SupportTicket.countDocuments(),
      User.countDocuments({ 
        isActive: true, 
        lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      })
    ]);

    // Get recent activity
    const recentJournals = await Journal.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .select('title createdAt user');

    const recentTickets = await SupportTicket.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .select('ticketNumber subject status priority createdAt user');

    const upcomingAppointments = await Appointment.find({
      scheduledDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'confirmed'] }
    })
      .sort({ scheduledDate: 1 })
      .limit(5)
      .populate('student counselor', 'name')
      .select('title scheduledDate student counselor status');

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalCounselors,
          totalJournals,
          totalQuizzes,
          totalGroups,
          totalAppointments,
          totalTickets,
          activeUsers
        },
        recentActivity: {
          journals: recentJournals,
          tickets: recentTickets,
          appointments: upcomingAppointments
        }
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin dashboard data'
    });
  }
});

// System settings endpoints
router.get('/settings', async (req, res) => {
  // Return current system settings
  const settings = {
    app: {
      name: 'EIRA',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    },
    features: {
      aiIntegration: !!process.env.OPENAI_API_KEY,
      emailService: !!process.env.EMAIL_USER,
      fileUpload: !!process.env.CLOUDINARY_CLOUD_NAME,
      realTimeChat: true
    },
    limits: {
      maxFileSize: '5MB',
      maxJournalLength: 5000,
      maxGroupMembers: 500,
      sessionTimeout: '7d'
    }
  };

  res.status(200).json({
    success: true,
    data: settings
  });
});

// System health check
router.get('/health', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    
    const health = {
      status: 'healthy',
      timestamp: new Date(),
      services: {
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        ai: process.env.OPENAI_API_KEY ? 'configured' : 'not configured',
        email: process.env.EMAIL_USER ? 'configured' : 'not configured',
        storage: process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'not configured'
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
      },
      uptime: Math.floor(process.uptime()) + ' seconds'
    };

    res.status(200).json({
      success: true,
      data: health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error.message
    });
  }
});

module.exports = router;
