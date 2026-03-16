const axios = require('axios');
const { getCompanionFrameResponse } = require('./services/aiService');
require('dotenv').config();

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
      const result = await getCompanionFrameResponse(message, {
        userId: 'test_user_123',
        name: 'Test User',
        language: 'English'
      });

      console.log('✅ Response received:');
      console.log('📥 Success:', result.success);
      console.log('📥 Reply:', result.reply);
      console.log('📥 Risk Level:', result.riskLevel);
      console.log('📥 Resources:', result.resources.length, 'resources provided');
      
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
    
    // Wait 500ms between requests
    if (i < testMessages.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
};

// Test CompanionFrame API integration
const testCompanionFrameAPI = async () => {
  console.log('🧪 Testing CompanionFrame API Integration...\n');

  const API_URL = 'https://api.companionframe.com/v1/chat/message';
  const API_KEY = process.env.COMPANIONFRAME_API_KEY;

  if (!API_KEY) {
    console.error('❌ COMPANIONFRAME_API_KEY not found in environment variables');
    return;
  }

  console.log('✅ API Key found:', API_KEY.substring(0, 10) + '...');

  const testMessages = [
    "Hello, how are you?",
    "I'm feeling anxious about my exams",
    "Can you help me with stress management?",
    "I feel overwhelmed with my coursework"
  ];

  for (let i = 0; i < testMessages.length; i++) {
    const message = testMessages[i];
    console.log(`\n📤 Test ${i + 1}: "${message}"`);
    
    try {
      const response = await axios.post(
        API_URL,
        {
          message: message,
          character: "GentleListener",
          user_id: "eira_test_user"
        },
        {
          headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Content-Type": "application/json"
          },
          timeout: 10000
        }
      );

      console.log('✅ Response received:');
      console.log('📥 Status:', response.status);
      console.log('📥 Data:', JSON.stringify(response.data, null, 2));
      
    } catch (error) {
      console.error('❌ Error:', error.message);
      
      if (error.response) {
        console.error('📥 Status:', error.response.status);
        console.error('📥 Data:', error.response.data);
      }
    }
    
    // Wait 1 second between requests to avoid rate limiting
    if (i < testMessages.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
};

// Test local backend endpoint
const testLocalBackend = async () => {
  console.log('\n\n🧪 Testing Local Backend Endpoint...\n');

  const BACKEND_URL = 'http://localhost:5000/api/chatbot/message';
  
  // First, we need to simulate authentication
  // For testing purposes, we'll test the endpoint structure
  console.log('📍 Backend endpoint:', BACKEND_URL);
  console.log('⚠️  Note: This endpoint requires authentication. Test with proper auth token.');
  
  const testPayload = {
    message: "Hello, I need some emotional support"
  };
  
  console.log('📤 Test payload:', JSON.stringify(testPayload, null, 2));
  console.log('💡 To test with authentication, use a tool like Postman or curl with a valid JWT token.');
};

// Run tests
const runTests = async () => {
  try {
    await testCompanionFrameService();
    await testCompanionFrameAPI();
    await testLocalBackend();
    console.log('\n✅ Tests completed!');
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
};

runTests();
