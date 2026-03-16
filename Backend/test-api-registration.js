const axios = require('axios');

async function testAPIRegistration() {
  try {
    console.log('🔄 Testing API registration endpoint...');
    
    const testUser = {
      name: 'API Test User',
      email: 'apitest@example.com',
      password: 'password123',
      phone: '+1234567890'
    };
    
    console.log('📤 Sending registration request...');
    
    const response = await axios.post('http://localhost:5000/api/auth/register', testUser, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Registration successful!');
    console.log('📋 Response:');
    console.log(`   Status: ${response.status}`);
    console.log(`   Success: ${response.data.success}`);
    console.log(`   Message: ${response.data.message}`);
    console.log(`   User ID: ${response.data.user.id}`);
    console.log(`   User Name: ${response.data.user.name}`);
    console.log(`   User Email: ${response.data.user.email}`);
    console.log(`   Token received: ${response.data.token ? 'Yes' : 'No'}`);
    
    // Now test login with the same user
    console.log('\n🔄 Testing login with registered user...');
    
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: testUser.email,
      password: testUser.password
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Login successful!');
    console.log(`   Login Status: ${loginResponse.status}`);
    console.log(`   Login Message: ${loginResponse.data.message}`);
    
  } catch (error) {
    console.error('❌ API test failed:');
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Message: ${error.response.data.message}`);
      console.log(`   Data:`, error.response.data);
    } else {
      console.log(`   Error: ${error.message}`);
    }
  }
}

// Run the test
testAPIRegistration();
