const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function testDatabaseConnection() {
  try {
    console.log('🔄 Testing MongoDB connection...');
    console.log('📍 Connecting to:', process.env.MONGODB_URI.replace(/\/\/.*@/, '//***:***@'));
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB successfully!');
    
    // Get database name
    const dbName = mongoose.connection.db.databaseName;
    console.log('📊 Connected to database:', dbName);
    
    // List all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('📁 Available collections:', collections.map(c => c.name));
    
    // Count users in the database
    const userCount = await User.countDocuments();
    console.log('👥 Total users in database:', userCount);
    
    // Get all users (limit to 5 for testing)
    const users = await User.find().limit(5).select('name email role createdAt');
    console.log('📋 Sample users:');
    users.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.name} (${user.email}) - Role: ${user.role} - Created: ${user.createdAt}`);
    });
    
    if (userCount === 0) {
      console.log('⚠️  No users found in the database!');
      console.log('💡 This could mean:');
      console.log('   1. Users are being saved to a different database');
      console.log('   2. Registration is not working properly');
      console.log('   3. You need to register a new user');
    }
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the test
testDatabaseConnection();
