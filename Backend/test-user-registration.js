const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function testUserRegistration() {
  try {
    console.log('🔄 Testing user registration...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Test user data
    const testUser = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      phone: '+1234567890',
      role: 'user'
    };
    
    // Check if test user already exists
    const existingUser = await User.findOne({ email: testUser.email });
    if (existingUser) {
      console.log('🗑️  Removing existing test user...');
      await User.deleteOne({ email: testUser.email });
    }
    
    console.log('👤 Creating test user...');
    
    // Create user directly using the model
    const user = await User.create({
      name: testUser.name.trim(),
      email: testUser.email.toLowerCase(),
      password: testUser.password,
      phone: testUser.phone || '',
      role: testUser.role
    });
    
    console.log('✅ User created successfully!');
    console.log('📋 User details:');
    console.log(`   ID: ${user._id}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Created: ${user.createdAt}`);
    
    // Verify user was saved
    const savedUser = await User.findById(user._id);
    if (savedUser) {
      console.log('✅ User successfully saved to database');
    } else {
      console.log('❌ User not found in database after creation');
    }
    
    // Count total users
    const userCount = await User.countDocuments();
    console.log(`👥 Total users in database: ${userCount}`);
    
    // Clean up test user
    console.log('🧹 Cleaning up test user...');
    await User.deleteOne({ email: testUser.email });
    console.log('✅ Test user removed');
    
  } catch (error) {
    console.error('❌ Error during user registration test:', error);
    
    if (error.name === 'ValidationError') {
      console.log('📝 Validation errors:');
      Object.keys(error.errors).forEach(key => {
        console.log(`   ${key}: ${error.errors[key].message}`);
      });
    }
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the test
testUserRegistration();
