const axios = require('axios');

async function testUserLogin() {
  try {
    console.log('🔄 Testing login with your actual credentials...');
    
    // Try to login with your email (the one shown in the profile screenshot)
    const loginData = {
      email: 'rishabh.kumar.co2@gmail.com',
      password: 'your_password_here' // You'll need to replace this
    };
    
    console.log('📤 Attempting login...');
    console.log(`📧 Email: ${loginData.email}`);
    
    const response = await axios.post('http://localhost:5000/api/auth/login', loginData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Login successful!');
    console.log('📋 User details:');
    console.log(`   ID: ${response.data.user.id}`);
    console.log(`   Name: ${response.data.user.name}`);
    console.log(`   Email: ${response.data.user.email}`);
    console.log(`   Role: ${response.data.user.role}`);
    console.log(`   Email Verified: ${response.data.user.isEmailVerified}`);
    
    // Test getting user profile with the token
    console.log('\n🔄 Testing profile access...');
    
    const profileResponse = await axios.get('http://localhost:5000/api/users/profile', {
      headers: {
        'Authorization': `Bearer ${response.data.token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Profile access successful!');
    console.log('📋 Full profile data available');
    
  } catch (error) {
    console.error('❌ Login test failed:');
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Message: ${error.response.data.message}`);
      
      if (error.response.status === 401) {
        console.log('\n💡 This means either:');
        console.log('   1. The user doesn\'t exist in the database');
        console.log('   2. The password is incorrect');
        console.log('   3. The user was created in a different database');
      }
    } else {
      console.log(`   Error: ${error.message}`);
    }
  }
}

console.log('⚠️  IMPORTANT: Please update the password in this script before running!');
console.log('📝 Edit the file and replace "your_password_here" with your actual password');
console.log('🔒 Then run: node check-user-login.js');

// Uncomment the line below after updating the password
// testUserLogin();
