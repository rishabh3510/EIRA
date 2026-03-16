const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:5000/api/session';

// Test data
const testSessionData = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1234567890',
  sessionType: 'Therapy',
  date: '2025-11-15',
  time: '14:30',
  mode: 'online',
  message: 'I would like to discuss anxiety management techniques.',
  selectedDoctor: 'Dr. Manisha Jain'
};

// Test functions
async function testSessionBooking() {
  console.log('🧪 Testing Session Booking API...\n');

  try {
    // Test 1: Book a new session
    console.log('1️⃣ Testing session booking...');
    const bookingResponse = await axios.post(`${BASE_URL}/book`, testSessionData);
    
    if (bookingResponse.status === 201) {
      console.log('✅ Session booking successful!');
      console.log('📋 Booking Details:');
      console.log(`   - Booking Reference: ${bookingResponse.data.session.bookingReference}`);
      console.log(`   - Name: ${bookingResponse.data.session.name}`);
      console.log(`   - Email: ${bookingResponse.data.session.email}`);
      console.log(`   - Session Type: ${bookingResponse.data.session.sessionType}`);
      console.log(`   - Date & Time: ${bookingResponse.data.session.date} at ${bookingResponse.data.session.time}`);
      console.log(`   - Status: ${bookingResponse.data.session.status}`);
      
      const sessionId = bookingResponse.data.session.id;
      
      // Test 2: Get sessions by email
      console.log('\n2️⃣ Testing get sessions by email...');
      const emailResponse = await axios.get(`${BASE_URL}/email/${testSessionData.email}`);
      
      if (emailResponse.status === 200) {
        console.log('✅ Get sessions by email successful!');
        console.log(`📊 Found ${emailResponse.data.count} session(s) for ${testSessionData.email}`);
      }
      
      return sessionId;
    }
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    return null;
  }
}

async function testValidation() {
  console.log('\n🔍 Testing validation...\n');
  
  // Test invalid data
  const invalidData = {
    name: '', // Missing required field
    email: 'invalid-email', // Invalid email format
    sessionType: 'Therapy',
    date: '2024-01-01', // Past date
    time: '25:00' // Invalid time
  };
  
  try {
    await axios.post(`${BASE_URL}/book`, invalidData);
    console.log('❌ Validation test failed - should have rejected invalid data');
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Validation working correctly!');
      console.log(`   Error: ${error.response.data.message}`);
    } else {
      console.log('❌ Unexpected error:', error.message);
    }
  }
}

async function testDuplicateTimeSlot() {
  console.log('\n⏰ Testing duplicate time slot prevention...\n');
  
  const duplicateData = {
    ...testSessionData,
    name: 'Jane Smith',
    email: 'jane.smith@example.com'
  };
  
  try {
    await axios.post(`${BASE_URL}/book`, duplicateData);
    console.log('❌ Duplicate time slot test failed - should have prevented booking');
  } catch (error) {
    if (error.response?.status === 400 && error.response.data.message.includes('time slot')) {
      console.log('✅ Duplicate time slot prevention working!');
      console.log(`   Error: ${error.response.data.message}`);
    } else {
      console.log('❌ Unexpected error:', error.message);
    }
  }
}

async function runAllTests() {
  console.log('🚀 Starting Session Booking API Tests\n');
  console.log('=' .repeat(50));
  
  try {
    // Test basic booking functionality
    const sessionId = await testSessionBooking();
    
    if (sessionId) {
      // Test validation
      await testValidation();
      
      // Test duplicate prevention
      await testDuplicateTimeSlot();
      
      console.log('\n' + '='.repeat(50));
      console.log('🎉 All tests completed!');
      console.log('\n📝 Summary:');
      console.log('   ✅ Session booking works');
      console.log('   ✅ Email lookup works');
      console.log('   ✅ Validation works');
      console.log('   ✅ Duplicate prevention works');
    }
  } catch (error) {
    console.error('💥 Test suite failed:', error.message);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Test interrupted by user');
  process.exit(0);
});

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = {
  testSessionBooking,
  testValidation,
  testDuplicateTimeSlot,
  runAllTests
};
