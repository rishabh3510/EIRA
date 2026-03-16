const axios = require('axios');

async function registerYourAccount() {
  try {
    console.log('🔄 Registering your account via API...');
    
    const userData = {
      name: 'Rishabh',  // From your profile screenshot
      email: 'rishabh.kumar.co2@gmail.com',
      password: 'your_password_here', // Replace with your desired password
      phone: '', // Optional
      role: 'admin' // Making you admin directly
    };
    
    console.log('📤 Sending registration request...');
    console.log(`📧 Email: ${userData.email}`);
    console.log(`👤 Name: ${userData.name}`);
    console.log(`🔑 Role: ${userData.role}`);
    
    const response = await axios.post('http://localhost:5000/api/auth/register', userData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Registration successful!');
    console.log('📋 Account details:');
    console.log(`   User ID: ${response.data.user.id}`);
    console.log(`   Name: ${response.data.user.name}`);
    console.log(`   Email: ${response.data.user.email}`);
    console.log(`   Role: ${response.data.user.role}`);
    console.log(`   Token: ${response.data.token.substring(0, 20)}...`);
    
    console.log('\n🎉 Your account is now registered as an admin!');
    console.log('🔍 You can now access all user data via:');
    console.log('   • GET /api/users (list all users)');
    console.log('   • GET /api/admin/dashboard (admin dashboard)');
    console.log('   • MongoDB Atlas: eira database → users collection');
    
  } catch (error) {
    console.error('❌ Registration failed:');
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Message: ${error.response.data.message}`);
      
      if (error.response.data.message.includes('already exists')) {
        console.log('\n✅ User already exists! This is good.');
        console.log('💡 Try logging in with your existing credentials.');
      }
    } else {
      console.log(`   Error: ${error.message}`);
    }
  }
}

console.log('⚠️  IMPORTANT: Please update the password in this script before running!');
console.log('📝 Edit the file and replace "your_password_here" with your desired password');
console.log('🔒 Then run: node register-your-account.js');

// Uncomment the line below after updating the password
// registerYourAccount();
