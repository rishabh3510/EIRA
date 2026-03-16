const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function makeUserAdmin() {
  try {
    console.log('🔄 Connecting to database...');
    
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Replace with your actual email
    const userEmail = 'rishabh.kumar.co2@gmail.com'; // Update this with your email
    
    const user = await User.findOne({ email: userEmail });
    
    if (!user) {
      console.log(`❌ User with email ${userEmail} not found`);
      console.log('📋 Available users:');
      const allUsers = await User.find().select('name email role');
      allUsers.forEach(u => console.log(`   ${u.name} (${u.email}) - ${u.role}`));
    } else {
      console.log(`👤 Found user: ${user.name} (${user.email})`);
      console.log(`📊 Current role: ${user.role}`);
      
      user.role = 'admin';
      await user.save();
      
      console.log('✅ User role updated to admin!');
      console.log(`🎉 ${user.name} is now an administrator`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

makeUserAdmin();
