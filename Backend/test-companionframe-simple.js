require('dotenv').config();

// Simple test for CompanionFrame integration without importing the full aiService
const axios = require('axios');

// Mock emotional support responses
const MOCK_RESPONSES = [
  "I hear you, and I want you to know that what you're feeling is completely valid. It takes courage to share what's on your mind.",
  "That sounds really challenging. You're not alone in feeling this way, and it's okay to take things one step at a time.",
  "Thank you for trusting me with your feelings. It's completely normal to feel overwhelmed sometimes. What's one small thing that might help you feel a bit better right now?"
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
  
  // General supportive response
  const randomIndex = Math.floor(Math.random() * MOCK_RESPONSES.length);
  return MOCK_RESPONSES[randomIndex];
};

// Test CompanionFrame service integration
const testCompanionFrameService = async () => {
  console.log('🧪 Testing CompanionFrame Service Integration...\n');

  const testMessages = [
    "Hello, how are you?",
    "I'm feeling anxious about my exams",
    "Can you help me with stress management?",
    "I feel overwhelmed with my coursework",
    "I'm feeling lonely and isolated",
    "I'm having trouble sleeping due to stress"
  ];

  for (let i = 0; i < testMessages.length; i++) {
    const message = testMessages[i];
    console.log(`\n📤 Test ${i + 1}: "${message}"`);
    
    try {
      // Simulate the CompanionFrame service logic
      let aiReply;
      
      try {
        // Try CompanionFrame API first (will fail for now)
        const response = await axios.post(
          'https://api.companionframe.com/v1/chat/message',
          {
            message: message,
            character: "GentleListener",
            user_id: "eira_test_user"
          },
          {
            headers: {
              "Authorization": `Bearer ${process.env.COMPANIONFRAME_API_KEY}`,
              "Content-Type": "application/json"
            },
            timeout: 5000
          }
        );
        
        aiReply = response.data.message || response.data.reply || response.data.response;
        console.log('✅ CompanionFrame API response received');
        
      } catch (apiError) {
        console.log('⚠️ CompanionFrame API unavailable, using mock emotional support response');
        aiReply = getMockEmotionalResponse(message);
      }

      const result = {
        success: true,
        reply: aiReply,
        riskLevel: 'low',
        shouldEscalate: false,
        resources: []
      };

      console.log('✅ Response received:');
      console.log('📥 Success:', result.success);
      console.log('📥 Reply:', result.reply.substring(0, 100) + '...');
      console.log('📥 Risk Level:', result.riskLevel);
      
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
    
    // Wait 500ms between requests
    if (i < testMessages.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
};

// Run test
testCompanionFrameService().then(() => {
  console.log('\n✅ Test completed!');
}).catch(error => {
  console.error('\n❌ Test failed:', error.message);
});
