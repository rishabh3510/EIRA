const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testSignup() {
  try {
    console.log('🧪 Testing User Registration...');
    
    const testUser = {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'password123',
      phone: '1234567890'
    };
    
    console.log('📝 Registering user:', testUser.email);
    
    // Make registration request
    const response = await axios.post(`${BASE_URL}/api/auth/register`, testUser);
    
    console.log('✅ Registration Response:');
    console.log('- Status:', response.status);
    console.log('- Success:', response.data.success);
    console.log('- Message:', response.data.message);
    
    if (response.data.token) {
      console.log('- Token received:', response.data.token.substring(0, 20) + '...');
      
      // Test getting user profile with the token
      const profileResponse = await axios.get(`${BASE_URL}/api/users/profile`, {
        headers: {
          'Authorization': `Bearer ${response.data.token}`
        }
      });
      
      console.log('\n👤 User Profile Retrieved:');
      console.log('- Name:', profileResponse.data.data.name);
      console.log('- Email:', profileResponse.data.data.email);
      console.log('- Phone:', profileResponse.data.data.phone);
      console.log('- Role:', profileResponse.data.data.role);
      console.log('- Created At:', profileResponse.data.data.createdAt);
    }
    
  } catch (error) {
    console.error('❌ Registration failed:');
    if (error.response) {
      console.error('- Status:', error.response.status);
      console.error('- Message:', error.response.data.message);
    } else {
      console.error('- Error:', error.message);
    }
  }
}

// Test login with existing user
async function testLogin() {
  try {
    console.log('\n🔐 Testing User Login...');
    
    const loginData = {
      email: 'testuser@example.com',
      password: 'password123'
    };
    
    const response = await axios.post(`${BASE_URL}/api/auth/login`, loginData);
    
    console.log('✅ Login Response:');
    console.log('- Status:', response.status);
    console.log('- Success:', response.data.success);
    console.log('- Message:', response.data.message);
    
    if (response.data.token) {
      console.log('- Token received:', response.data.token.substring(0, 20) + '...');
      
      // Test getting user profile
      const profileResponse = await axios.get(`${BASE_URL}/api/users/profile`, {
        headers: {
          'Authorization': `Bearer ${response.data.token}`
        }
      });
      
      console.log('\n👤 User Profile After Login:');
      console.log('- Name:', profileResponse.data.data.name);
      console.log('- Email:', profileResponse.data.data.email);
      console.log('- Phone:', profileResponse.data.data.phone);
      console.log('- Role:', profileResponse.data.data.role);
    }
    
  } catch (error) {
    console.error('❌ Login failed:');
    if (error.response) {
      console.error('- Status:', error.response.status);
      console.error('- Message:', error.response.data.message);
    } else {
      console.error('- Error:', error.message);
    }
  }
}

// Run tests
async function runTests() {
  await testSignup();
  await testLogin();
}

runTests();
