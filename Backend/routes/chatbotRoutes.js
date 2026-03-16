const express = require('express');
const {
  sendMessage,
  getConversationHistory,
  clearConversationHistory,
  getChatbotStats,
  getConversationStarters,
  reportResponse,
  getEmergencyResources
} = require('../controllers/chatbotController');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/emergency-resources', getEmergencyResources);
router.get('/starters', getConversationStarters);

// Test route for chatbot without authentication (for development)
router.post('/test-message', async (req, res) => {
  try {
    const { message, language = 'English' } = req.body;
    
    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    // Mock user for testing
    const mockUser = {
      _id: 'test-user-id',
      name: 'Test User',
      role: 'student',
      university: 'Test University',
      course: 'Test Course',
      preferences: {}
    };

    req.user = mockUser;
    
    // Use the existing sendMessage controller logic
    const { getChatbotResponse, getCompanionFrameResponse } = require('../services/aiService');
    
    const userContext = {
      name: mockUser.name,
      role: mockUser.role,
      language: language,
      university: mockUser.university,
      course: mockUser.course,
      preferences: mockUser.preferences
    };

    const aiResult = await getCompanionFrameResponse(message, {
      userId: mockUser._id,
      name: userContext.name,
      language: userContext.language
    });
    
    res.status(200).json({
      success: aiResult.success,
      reply: aiResult.reply,
      data: {
        message: aiResult.reply,
        riskLevel: aiResult.riskLevel,
        shouldEscalate: aiResult.shouldEscalate,
        resources: aiResult.resources,
        conversationId: mockUser._id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Test chatbot error:', error);
    
    const fallbackMessage = "I'm sorry, I'm having trouble processing your message right now. Please try again in a moment.";
    
    res.status(200).json({
      success: false,
      reply: fallbackMessage,
      data: {
        message: fallbackMessage,
        riskLevel: 'low',
        shouldEscalate: false,
        resources: [],
        conversationId: 'test-user-id',
        timestamp: new Date().toISOString(),
        error: 'AI service temporarily unavailable'
      }
    });
  }
});

// Protected routes
router.use(protect);

router.post('/message', sendMessage);
router.get('/history', getConversationHistory);
router.delete('/history', clearConversationHistory);
router.get('/stats', getChatbotStats);
router.post('/report', reportResponse);

module.exports = router;
