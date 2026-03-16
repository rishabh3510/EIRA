const { asyncHandler } = require('../middleware/errorHandler');
const { getChatbotResponse, getCompanionFrameResponse } = require('../services/aiService');
const User = require('../models/User');

// Store conversation history in memory (in production, use Redis or database)
const conversationStore = new Map();

// @desc    Send message to chatbot
// @route   POST /api/chatbot/message
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { message, language = 'English' } = req.body;

  if (!message || message.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message content is required'
    });
  }

  const userId = req.user._id.toString();
  
  // Get or initialize conversation history
  let conversationHistory = conversationStore.get(userId) || [];
  
  // User context for better responses
  const userContext = {
    name: req.user.name,
    role: req.user.role,
    language: language,
    university: req.user.university,
    course: req.user.course,
    preferences: req.user.preferences
  };

  try {
    // Get AI response from CompanionFrame API
    const aiResult = await getCompanionFrameResponse(message, {
      userId: userId,
      name: userContext.name,
      language: userContext.language
    });
    
    // Add to conversation history
    conversationHistory.push(
      { role: 'user', content: message },
      { role: 'assistant', content: aiResult.reply }
    );
    
    // Keep only last 20 messages to manage memory
    if (conversationHistory.length > 20) {
      conversationHistory = conversationHistory.slice(-20);
    }
    
    // Store updated conversation
    conversationStore.set(userId, conversationHistory);
    
    // Log high-risk conversations
    if (aiResult.riskLevel === 'critical' || aiResult.shouldEscalate) {
      console.log(`CRITICAL: High-risk conversation detected for user ${userId}`);
      // TODO: Implement immediate counselor notification
    }

    res.status(200).json({
      success: aiResult.success,
      reply: aiResult.reply,
      data: {
        message: aiResult.reply,
        riskLevel: aiResult.riskLevel,
        shouldEscalate: aiResult.shouldEscalate,
        resources: aiResult.resources,
        conversationId: userId,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    
    // Fallback response
    const fallbackMessage = "I'm sorry, I'm having trouble processing your message right now. If you're experiencing a mental health crisis, please reach out to a counselor or emergency services immediately. Otherwise, please try again in a moment.";
    
    res.status(200).json({
      success: false,
      reply: fallbackMessage,
      data: {
        message: fallbackMessage,
        riskLevel: 'low',
        shouldEscalate: false,
        resources: [
          {
            name: "Emergency Services",
            contact: "911",
            type: "emergency"
          },
          {
            name: "Crisis Text Line",
            contact: "Text HOME to 741741",
            type: "crisis"
          }
        ],
        conversationId: userId,
        timestamp: new Date().toISOString(),
        error: 'AI service temporarily unavailable'
      }
    });
  }
});

// @desc    Get conversation history
// @route   GET /api/chatbot/history
// @access  Private
const getConversationHistory = asyncHandler(async (req, res) => {
  const { limit = 50 } = req.query;
  const userId = req.user._id.toString();
  
  const conversationHistory = conversationStore.get(userId) || [];
  
  // Return last N messages
  const recentHistory = conversationHistory.slice(-parseInt(limit));
  
  res.status(200).json({
    success: true,
    data: {
      messages: recentHistory,
      totalMessages: conversationHistory.length
    }
  });
});

// @desc    Clear conversation history
// @route   DELETE /api/chatbot/history
// @access  Private
const clearConversationHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id.toString();
  
  conversationStore.delete(userId);
  
  res.status(200).json({
    success: true,
    message: 'Conversation history cleared successfully'
  });
});

// @desc    Get chatbot statistics
// @route   GET /api/chatbot/stats
// @access  Private
const getChatbotStats = asyncHandler(async (req, res) => {
  const userId = req.user._id.toString();
  const conversationHistory = conversationStore.get(userId) || [];
  
  // Calculate basic stats
  const totalMessages = conversationHistory.length;
  const userMessages = conversationHistory.filter(msg => msg.role === 'user').length;
  const botMessages = conversationHistory.filter(msg => msg.role === 'assistant').length;
  
  // Estimate session duration (rough calculation)
  const sessionStart = conversationHistory.length > 0 ? new Date() : null;
  const estimatedDuration = sessionStart ? Math.floor((Date.now() - sessionStart.getTime()) / 1000 / 60) : 0;
  
  res.status(200).json({
    success: true,
    data: {
      totalMessages,
      userMessages,
      botMessages,
      estimatedSessionDuration: `${estimatedDuration} minutes`,
      hasActiveConversation: totalMessages > 0,
      lastActivity: conversationHistory.length > 0 ? new Date().toISOString() : null
    }
  });
});

// @desc    Get suggested conversation starters
// @route   GET /api/chatbot/starters
// @access  Private
const getConversationStarters = asyncHandler(async (req, res) => {
  const starters = [
    {
      category: 'Mood Check',
      suggestions: [
        "How are you feeling today?",
        "I'm having a tough day, can we talk?",
        "I feel anxious about my upcoming exams",
        "I'm feeling overwhelmed with my coursework"
      ]
    },
    {
      category: 'Coping Strategies',
      suggestions: [
        "What are some ways to manage stress?",
        "Can you help me with relaxation techniques?",
        "I need help with time management",
        "How can I improve my sleep schedule?"
      ]
    },
    {
      category: 'Social Support',
      suggestions: [
        "I'm feeling lonely at university",
        "How can I make new friends?",
        "I'm having trouble with my relationships",
        "I feel like I don't fit in"
      ]
    },
    {
      category: 'Academic Support',
      suggestions: [
        "I'm struggling with motivation to study",
        "How can I deal with exam anxiety?",
        "I'm worried about my grades",
        "I feel like I'm falling behind in my studies"
      ]
    },
    {
      category: 'Self-Care',
      suggestions: [
        "What are some self-care activities I can try?",
        "How can I build better habits?",
        "I want to improve my mental health",
        "Can you suggest some mindfulness exercises?"
      ]
    }
  ];

  res.status(200).json({
    success: true,
    data: starters
  });
});

// @desc    Report inappropriate response
// @route   POST /api/chatbot/report
// @access  Private
const reportResponse = asyncHandler(async (req, res) => {
  const { messageIndex, reason, feedback } = req.body;
  const userId = req.user._id.toString();

  if (!reason) {
    return res.status(400).json({
      success: false,
      message: 'Reason for reporting is required'
    });
  }

  // Log the report (in production, store in database)
  console.log(`Response reported by user ${userId}:`, {
    messageIndex,
    reason,
    feedback,
    timestamp: new Date().toISOString()
  });

  res.status(200).json({
    success: true,
    message: 'Thank you for your feedback. We will review this response to improve our service.'
  });
});

// @desc    Get emergency resources
// @route   GET /api/chatbot/emergency-resources
// @access  Public
const getEmergencyResources = asyncHandler(async (req, res) => {
  const resources = [
    {
      name: "National Suicide Prevention Lifeline",
      contact: "988",
      description: "24/7 crisis support",
      type: "crisis",
      availability: "24/7"
    },
    {
      name: "Crisis Text Line",
      contact: "Text HOME to 741741",
      description: "Text-based crisis support",
      type: "crisis",
      availability: "24/7"
    },
    {
      name: "SAMHSA National Helpline",
      contact: "1-800-662-4357",
      description: "Mental health and substance abuse support",
      type: "mental-health",
      availability: "24/7"
    },
    {
      name: "Campus Counseling Center",
      contact: "Contact your student services",
      description: "On-campus mental health support",
      type: "counseling",
      availability: "Business hours"
    },
    {
      name: "Emergency Services",
      contact: "911",
      description: "Immediate emergency assistance",
      type: "emergency",
      availability: "24/7"
    }
  ];

  res.status(200).json({
    success: true,
    data: resources
  });
});

module.exports = {
  sendMessage,
  getConversationHistory,
  clearConversationHistory,
  getChatbotStats,
  getConversationStarters,
  reportResponse,
  getEmergencyResources
};
