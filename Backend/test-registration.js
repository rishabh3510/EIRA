const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

const BASE_URL = 'http://localhost:5000';

// Test user registration and MongoDB storage
async function testRegistration() {
  try {
    console.log('🧪 Testing User Registration & MongoDB Storage\n');
    
    // Test data
    const testUser = {
      name: 'Test User',
      email: `test${Date.now()}@example.com`, // Unique email
      password: 'password123',
      phone: '+1234567890'
    };
    
    console.log('📝 Registering user:', testUser.email);
    
    // Make registration request
    const response = await axios.post(`${BASE_URL}/api/auth/register`, testUser);
    
    console.log('✅ Registration Response:');
    console.log('- Status:', response.status);
    console.log('- Success:', response.data.success);
    console.log('- Message:', response.data.message);
    console.log('- Token received:', !!response.data.token);
    console.log('- User ID:', response.data.user.id);
    console.log('- User Name:', response.data.user.name);
    console.log('- User Email:', response.data.user.email);
    
    // Now check MongoDB directly
    console.log('\n🔍 Checking MongoDB for user data...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    const User = require('./models/User');
    
    const savedUser = await User.findOne({ email: testUser.email });
    
    if (savedUser) {
      console.log('✅ User found in MongoDB!');
      console.log('- MongoDB ID:', savedUser._id);
      console.log('- Name:', savedUser.name);
      console.log('- Email:', savedUser.email);
      console.log('- Phone:', savedUser.phone);
      console.log('- Role:', savedUser.role);
      console.log('- Created At:', savedUser.createdAt);
      console.log('- Email Verified:', savedUser.isEmailVerified);
      console.log('- Is Active:', savedUser.isActive);
      
      // Clean up test user
      await User.deleteOne({ _id: savedUser._id });
      console.log('🧹 Test user cleaned up from database');
    } else {
      console.log('❌ User NOT found in MongoDB!');
    }
    
  } catch (error) {
    if (error.response) {
      console.error('❌ Registration failed:');
      console.error('- Status:', error.response.status);
      console.error('- Error:', error.response.data);
    } else {
      console.error('❌ Error:', error.message);
    }
  } finally {
    await mongoose.connection.close();
    console.log('\n🏁 Test completed!');
  }
}

// Test login with the registered user
async function testLogin() {
  try {
    console.log('\n🔐 Testing User Login...');
    
    const loginData = {
      email: 'test@example.com',
      password: 'password123'
    };
    
    const response = await axios.post(`${BASE_URL}/api/auth/login`, loginData);
    
    console.log('✅ Login Response:');
    console.log('- Status:', response.status);
    console.log('- Success:', response.data.success);
    console.log('- Token received:', !!response.data.token);
    console.log('- User ID:', response.data.user.id);
    
  } catch (error) {
    if (error.response) {
      console.log('ℹ️ Login test (expected to fail with test user):');
      console.log('- Status:', error.response.status);
      console.log('- Message:', error.response.data.message);
    }
  }
}

// Run tests
async function runTests() {
  console.log('🚀 EIRA Registration & MongoDB Test Suite');
  console.log('=' .repeat(50));
  
  await testRegistration();
  await testLogin();
  
  console.log('\n' + '='.repeat(50));
  console.log('✨ All tests completed!');
  process.exit(0);
}

runTests().catch(console.error);
