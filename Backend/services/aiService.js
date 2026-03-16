const OpenAI = require('openai');
const axios = require('axios');

// Initialize OpenAI client (only if API key is provided)
let openai = null;
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

// CompanionFrame API configuration
const COMPANIONFRAME_API_URL = 'https://api.companionframe.com/v1/chat/message';
const COMPANIONFRAME_API_KEY = process.env.COMPANIONFRAME_API_KEY;

// Mock emotional support responses for when CompanionFrame API is unavailable
const MOCK_RESPONSES = [
  "I hear you, and I want you to know that what you're feeling is completely valid. It takes courage to share what's on your mind.",
  "That sounds really challenging. You're not alone in feeling this way, and it's okay to take things one step at a time.",
  "Thank you for trusting me with your feelings. It's completely normal to feel overwhelmed sometimes. What's one small thing that might help you feel a bit better right now?",
  "I can sense that you're going through a difficult time. Remember that it's okay to not be okay, and seeking support shows real strength.",
  "Your feelings matter, and you deserve to be heard. Sometimes just talking about what's bothering us can help lighten the load a little.",
  "I'm here to listen without judgment. It sounds like you're carrying a lot right now. What would feel most supportive for you in this moment?",
  "That must feel really heavy. You're being so brave by reaching out and sharing what's on your heart.",
  "I want you to know that your struggles are real and valid. You don't have to face this alone - there are people who care about you.",
  "It takes strength to acknowledge when we're struggling. What you're feeling makes complete sense given what you're going through.",
  "I'm glad you felt comfortable sharing that with me. Your wellbeing matters, and it's important to take care of yourself during difficult times."
];

// Function to get a contextual mock response
const getMockEmotionalResponse = (message) => {
  const lowerMessage = message.toLowerCase();
  
  // Anxiety-related responses
  if (lowerMessage.includes('anxious') || lowerMessage.includes('anxiety') || lowerMessage.includes('worried')) {
    return "I understand that anxiety can feel overwhelming. It's your mind's way of trying to protect you, even when it doesn't feel helpful. Have you tried taking some slow, deep breaths? Sometimes grounding techniques like naming 5 things you can see, 4 you can hear, 3 you can touch, 2 you can smell, and 1 you can taste can help bring you back to the present moment.";
  }
  
  // Stress-related responses
  if (lowerMessage.includes('stress') || lowerMessage.includes('overwhelmed') || lowerMessage.includes('pressure')) {
    return "Stress can feel like it's taking over everything, but you're stronger than you know. It might help to break things down into smaller, manageable pieces. What's one small step you could take today that might help reduce some of that pressure?";
  }
  
  // Academic/exam stress
  if (lowerMessage.includes('exam') || lowerMessage.includes('test') || lowerMessage.includes('study') || lowerMessage.includes('grade')) {
    return "Academic pressure can be really intense. Remember that your worth isn't defined by your grades or test scores. You're doing your best, and that's what matters. Have you considered talking to a counselor or academic advisor about strategies that might help?";
  }
  
  // Loneliness/isolation
  if (lowerMessage.includes('lonely') || lowerMessage.includes('alone') || lowerMessage.includes('isolated')) {
    return "Feeling lonely can be one of the hardest emotions to sit with. Please know that even when you feel alone, there are people who care about you. Sometimes reaching out to just one person - a friend, family member, or counselor - can help bridge that gap. You took a brave step by talking to me today.";
  }
  
  // Depression-related
  if (lowerMessage.includes('depressed') || lowerMessage.includes('sad') || lowerMessage.includes('hopeless')) {
    return "I'm really glad you shared this with me. Depression can make everything feel heavy and difficult, but please know that these feelings, while very real, are temporary. You deserve support and care. Have you considered speaking with a mental health professional? They can provide tools and strategies that might help.";
  }
  
  // General supportive response
  const randomIndex = Math.floor(Math.random() * MOCK_RESPONSES.length);
  return MOCK_RESPONSES[randomIndex];
};

// Mental health keywords for risk assessment
const CRISIS_KEYWORDS = [
  'suicide', 'kill myself', 'end it all', 'not worth living', 'better off dead',
  'hurt myself', 'self harm', 'cut myself', 'overdose', 'jump off',
  'no point', 'give up', 'can\'t go on', 'hopeless', 'worthless'
];

const HIGH_RISK_KEYWORDS = [
  'depressed', 'anxiety', 'panic', 'scared', 'terrified', 'overwhelmed',
  'lonely', 'isolated', 'empty', 'numb', 'broken', 'lost', 'trapped'
];

// Analyze journal entry for sentiment and risk
const analyzeJournalEntry = async (content, mood) => {
  try {
    // Check for crisis keywords first
    const lowerContent = content.toLowerCase();
    const hasCrisisKeywords = CRISIS_KEYWORDS.some(keyword => 
      lowerContent.includes(keyword)
    );
    
    if (hasCrisisKeywords) {
      return {
        sentiment: 'negative',
        emotionalState: ['crisis', 'suicidal ideation'],
        riskLevel: 'critical',
        suggestions: [
          'Please reach out to a counselor immediately',
          'Contact emergency services if you are in immediate danger',
          'You are not alone - help is available'
        ],
        keyWords: CRISIS_KEYWORDS.filter(keyword => lowerContent.includes(keyword))
      };
    }

    const prompt = `
    Analyze this journal entry for mental health insights. Provide a JSON response with the following structure:
    {
      "sentiment": "positive|negative|neutral|mixed",
      "emotionalState": ["array", "of", "emotions"],
      "riskLevel": "low|medium|high|critical",
      "suggestions": ["array", "of", "helpful", "suggestions"],
      "keyWords": ["important", "keywords", "from", "text"]
    }

    Journal Entry: "${content}"
    Mood Rating: ${mood}/10

    Consider the mood rating alongside the text. Lower mood ratings (1-3) should generally indicate higher risk levels.
    Focus on mental health, emotional wellbeing, and provide constructive, supportive suggestions.
    Keep suggestions practical and actionable.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a mental health analysis assistant. Analyze journal entries with empathy and provide helpful insights. Always prioritize user safety and wellbeing."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    const analysis = JSON.parse(response.choices[0].message.content);
    
    // Adjust risk level based on mood if needed
    if (mood <= 3 && analysis.riskLevel === 'low') {
      analysis.riskLevel = 'medium';
    }
    
    return analysis;
  } catch (error) {
    console.error('AI analysis error:', error);
    
    // Fallback analysis based on mood and keywords
    const lowerContent = content.toLowerCase();
    const hasHighRiskKeywords = HIGH_RISK_KEYWORDS.some(keyword => 
      lowerContent.includes(keyword)
    );
    
    let riskLevel = 'low';
    if (mood <= 3 || hasHighRiskKeywords) riskLevel = 'medium';
    if (mood <= 2) riskLevel = 'high';
    
    return {
      sentiment: mood >= 6 ? 'positive' : mood >= 4 ? 'neutral' : 'negative',
      emotionalState: mood <= 3 ? ['low mood', 'struggling'] : ['reflective'],
      riskLevel,
      suggestions: [
        'Consider talking to someone you trust',
        'Practice self-care activities',
        'Maintain a regular sleep schedule'
      ],
      keyWords: HIGH_RISK_KEYWORDS.filter(keyword => lowerContent.includes(keyword))
    };
  }
};

// Generate journal prompts
const generateJournalPrompts = async (category = 'general', mood = null) => {
  try {
    const moodContext = mood ? `The user's current mood is ${mood}/10.` : '';
    
    const prompt = `
    Generate 5 thoughtful journal prompts for mental health and self-reflection.
    Category: ${category}
    ${moodContext}
    
    Make the prompts:
    - Encouraging and supportive
    - Specific enough to guide writing
    - Appropriate for mental health journaling
    - Varied in focus (emotions, goals, gratitude, challenges, growth)
    
    Return as a JSON array of strings.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a mental health journaling assistant. Create prompts that encourage self-reflection, emotional awareness, and positive mental health practices."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Prompt generation error:', error);
    throw error;
  }
};

// Chatbot conversation
const getChatbotResponse = async (message, conversationHistory = [], userContext = {}) => {
  try {
    // Check for crisis indicators
    const lowerMessage = message.toLowerCase();
    const hasCrisisKeywords = CRISIS_KEYWORDS.some(keyword => 
      lowerMessage.includes(keyword)
    );

    if (hasCrisisKeywords) {
      return {
        response: "I'm very concerned about what you've shared. Your safety and wellbeing are important. Please consider reaching out to a counselor or crisis helpline immediately. If you're in immediate danger, please contact emergency services. You don't have to go through this alone - help is available.",
        riskLevel: 'critical',
        shouldEscalate: true,
        resources: [
          {
            name: "National Suicide Prevention Lifeline",
            contact: "988",
            type: "crisis"
          },
          {
            name: "Crisis Text Line",
            contact: "Text HOME to 741741",
            type: "crisis"
          }
        ]
      };
    }

    const systemPrompt = `
    You are EIRA, a compassionate AI mental health support assistant for students. Your role is to:
    
    1. Provide emotional support and validation
    2. Offer practical coping strategies and techniques
    3. Encourage professional help when appropriate
    4. Maintain a warm, empathetic, and non-judgmental tone
    5. Focus on mental health, wellness, and student-specific challenges
    
    Guidelines:
    - Always prioritize user safety
    - Provide evidence-based mental health information
    - Encourage self-care and healthy habits
    - Suggest professional help for serious concerns
    - Be supportive but not overly clinical
    - Keep responses conversational and relatable
    - Acknowledge emotions and validate feelings
    
    User context: ${JSON.stringify(userContext)}
    `;

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.slice(-10), // Keep last 10 messages for context
      { role: "user", content: message }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages,
      temperature: 0.7,
      max_tokens: 400,
      presence_penalty: 0.1,
      frequency_penalty: 0.1
    });

    const botResponse = response.choices[0].message.content;
    
    // Assess if response indicates need for professional help
    const shouldEscalate = lowerMessage.includes('therapy') || 
                          lowerMessage.includes('counselor') ||
                          lowerMessage.includes('help me') ||
                          HIGH_RISK_KEYWORDS.some(keyword => lowerMessage.includes(keyword));

    return {
      response: botResponse,
      riskLevel: shouldEscalate ? 'medium' : 'low',
      shouldEscalate: false,
      resources: shouldEscalate ? [
        {
          name: "Campus Counseling Services",
          contact: "Contact your student services",
          type: "counseling"
        }
      ] : []
    };
  } catch (error) {
    console.error('Chatbot response error:', error);
    
    return {
      response: "I'm sorry, I'm having trouble processing your message right now. If you're experiencing a mental health crisis, please reach out to a counselor or emergency services immediately. Otherwise, please try again in a moment.",
      riskLevel: 'low',
      shouldEscalate: false,
      resources: []
    };
  }
};

// CompanionFrame API integration for emotional support chatbot
const getCompanionFrameResponse = async (message, userContext = {}) => {
  try {
    // Check for crisis indicators first
    const lowerMessage = message.toLowerCase();
    const hasCrisisKeywords = CRISIS_KEYWORDS.some(keyword => 
      lowerMessage.includes(keyword)
    );

    if (hasCrisisKeywords) {
      return {
        success: true,
        reply: "I'm very concerned about what you've shared. Your safety and wellbeing are important. Please consider reaching out to a counselor or crisis helpline immediately. If you're in immediate danger, please contact emergency services. You don't have to go through this alone - help is available.",
        riskLevel: 'critical',
        shouldEscalate: true,
        resources: [
          {
            name: "National Suicide Prevention Lifeline",
            contact: "988",
            type: "crisis"
          },
          {
            name: "Crisis Text Line",
            contact: "Text HOME to 741741",
            type: "crisis"
          }
        ]
      };
    }

    let aiReply;
    
    try {
      // Try CompanionFrame API first
      const response = await axios.post(
        COMPANIONFRAME_API_URL,
        {
          message: message,
          character: "GentleListener",
          user_id: userContext.userId || "eira_user"
        },
        {
          headers: {
            "Authorization": `Bearer ${COMPANIONFRAME_API_KEY}`,
            "Content-Type": "application/json"
          },
          timeout: 10000 // 10 second timeout
        }
      );

      // Extract the AI response
      aiReply = response.data.message || response.data.reply || response.data.response;
      
      if (!aiReply) {
        throw new Error('No response message from CompanionFrame API');
      }
      
      console.log('✅ CompanionFrame API response received');
      
    } catch (apiError) {
      console.log('⚠️ CompanionFrame API unavailable, using mock emotional support response');
      
      // Use mock emotional support response as fallback
      aiReply = getMockEmotionalResponse(message);
    }

    // Assess if response indicates need for professional help
    const shouldEscalate = lowerMessage.includes('therapy') || 
                          lowerMessage.includes('counselor') ||
                          lowerMessage.includes('help me') ||
                          HIGH_RISK_KEYWORDS.some(keyword => lowerMessage.includes(keyword));

    return {
      success: true,
      reply: aiReply,
      riskLevel: shouldEscalate ? 'medium' : 'low',
      shouldEscalate: false,
      resources: shouldEscalate ? [
        {
          name: "Campus Counseling Services",
          contact: "Contact your student services",
          type: "counseling"
        }
      ] : []
    };

  } catch (error) {
    console.error('CompanionFrame API error:', error.message);
    
    // Check if it's a rate limit or API error
    if (error.response) {
      console.error('API Response Error:', error.response.status, error.response.data);
    }
    
    return {
      success: false,
      reply: "I'm sorry, I'm not available at the moment. Let's try again soon. If you're experiencing a mental health crisis, please reach out to a counselor or emergency services immediately.",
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
      error: 'CompanionFrame API temporarily unavailable'
    };
  }
};

// Generate quiz feedback
const generateQuizFeedback = async (quizType, score, answers, quizData) => {
  try {
    const prompt = `
    Generate personalized feedback for a mental health assessment quiz.
    
    Quiz Type: ${quizType}
    Score: ${score}
    Total Questions: ${quizData.questions?.length || 'unknown'}
    
    Provide a JSON response with:
    {
      "feedback": "Personalized feedback message",
      "insights": ["key", "insights", "array"],
      "recommendations": ["actionable", "recommendations"],
      "strengths": ["identified", "strengths"],
      "nextSteps": ["suggested", "next", "steps"]
    }
    
    Make the feedback:
    - Encouraging and supportive
    - Specific to the quiz results
    - Actionable and practical
    - Focused on growth and wellbeing
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a mental health assessment specialist providing supportive, personalized feedback based on quiz results."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.6,
      max_tokens: 500
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Quiz feedback generation error:', error);
    throw error;
  }
};

// Wellness activity suggestions
const getWellnessActivities = async (mood, preferences = {}) => {
  try {
    const prompt = `
    Suggest 5 wellness activities based on current mood and preferences.
    
    Current Mood: ${mood}/10
    Preferences: ${JSON.stringify(preferences)}
    
    Return as JSON array with objects containing:
    {
      "title": "Activity name",
      "description": "Brief description",
      "duration": "Estimated time",
      "difficulty": "easy|medium|hard",
      "category": "physical|mental|social|creative|relaxation"
    }
    
    Tailor activities to the mood level and make them practical for students.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a wellness coach providing personalized activity recommendations for mental health and wellbeing."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.8,
      max_tokens: 600
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Wellness activities generation error:', error);
    throw error;
  }
};

module.exports = {
  analyzeJournalEntry,
  generateJournalPrompts,
  getChatbotResponse,
  getCompanionFrameResponse,
  generateQuizFeedback,
  getWellnessActivities
};
