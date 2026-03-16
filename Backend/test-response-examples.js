require('dotenv').config();

// Test actual response examples
const testResponseExamples = async () => {
  console.log('🤖 CHATBOT RESPONSE EXAMPLES\n');
  
  // Simulate the actual responses users will see
  const examples = [
    {
      userMessage: "I'm feeling anxious about my exams",
      aiResponse: "I understand that anxiety can feel overwhelming. It's your mind's way of trying to protect you, even when it doesn't feel helpful. Have you tried taking some slow, deep breaths? Sometimes grounding techniques like naming 5 things you can see, 4 you can hear, 3 you can touch, 2 you can smell, and 1 you can taste can help bring you back to the present moment.",
      riskLevel: "medium",
      resources: [
        {
          name: "Campus Counseling Services",
          contact: "Contact your student services",
          type: "counseling"
        }
      ]
    },
    {
      userMessage: "I feel overwhelmed with my coursework",
      aiResponse: "Stress can feel like it's taking over everything, but you're stronger than you know. It might help to break things down into smaller, manageable pieces. What's one small step you could take today that might help reduce some of that pressure?",
      riskLevel: "medium",
      resources: []
    },
    {
      userMessage: "Hello, how are you?",
      aiResponse: "I hear you, and I want you to know that what you're feeling is completely valid. It takes courage to share what's on your mind.",
      riskLevel: "low",
      resources: []
    },
    {
      userMessage: "I'm feeling lonely at university",
      aiResponse: "Feeling lonely can be one of the hardest emotions to sit with. Please know that even when you feel alone, there are people who care about you. Sometimes reaching out to just one person - a friend, family member, or counselor - can help bridge that gap. You took a brave step by talking to me today.",
      riskLevel: "medium",
      resources: [
        {
          name: "Campus Counseling Services",
          contact: "Contact your student services",
          type: "counseling"
        }
      ]
    }
  ];

  examples.forEach((example, index) => {
    console.log(`📤 Example ${index + 1}:`);
    console.log(`User: "${example.userMessage}"`);
    console.log(`\n🤖 AI Response:`);
    console.log(`"${example.aiResponse}"`);
    console.log(`\n📊 Risk Level: ${example.riskLevel}`);
    console.log(`🏥 Resources: ${example.resources.length} provided`);
    if (example.resources.length > 0) {
      example.resources.forEach(resource => {
        console.log(`   - ${resource.name}: ${resource.contact}`);
      });
    }
    console.log('\n' + '='.repeat(80) + '\n');
  });

  // Show the actual JSON response format
  console.log('📋 ACTUAL API RESPONSE FORMAT:\n');
  const sampleResponse = {
    success: true,
    reply: examples[0].aiResponse,
    data: {
      message: examples[0].aiResponse,
      riskLevel: examples[0].riskLevel,
      shouldEscalate: false,
      resources: examples[0].resources,
      conversationId: "user_12345",
      timestamp: new Date().toISOString()
    }
  };
  
  console.log(JSON.stringify(sampleResponse, null, 2));
};

testResponseExamples();
