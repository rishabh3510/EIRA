const mongoose = require('mongoose');
require('dotenv').config();

// Test MongoDB connection
async function testMongoDB() {
  try {
    console.log('🔄 Testing MongoDB connection...');
    console.log('MongoDB URI:', process.env.MONGODB_URI.replace(/:[^:]*@/, ':****@'));
    
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ MongoDB connected successfully!');
    
    // Test creating a simple document
    const testSchema = new mongoose.Schema({ test: String });
    const TestModel = mongoose.model('Test', testSchema);
    
    const testDoc = new TestModel({ test: 'Backend test successful' });
    await testDoc.save();
    console.log('✅ Test document created successfully!');
    
    // Clean up test document
    await TestModel.deleteOne({ _id: testDoc._id });
    console.log('✅ Test document cleaned up!');
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed');
  }
}

// Test JWT token generation
function testJWT() {
  console.log('\n🔄 Testing JWT configuration...');
  const jwt = require('jsonwebtoken');
  
  try {
    const testPayload = { id: 'test123', email: 'test@example.com' };
    const token = jwt.sign(testPayload, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log('✅ JWT token generated successfully!');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ JWT token verified successfully!');
    console.log('Decoded payload:', decoded);
    
  } catch (error) {
    console.error('❌ JWT test failed:', error.message);
  }
}

// Test environment variables
function testEnvVars() {
  console.log('\n🔄 Testing environment variables...');
  
  const requiredVars = [
    'MONGODB_URI',
    'JWT_SECRET',
    'PORT',
    'NODE_ENV',
    'FRONTEND_URL'
  ];
  
  const missingVars = [];
  const placeholderVars = [];
  
  requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (!value) {
      missingVars.push(varName);
    } else if (value.includes('your_') || value.includes('placeholder')) {
      placeholderVars.push(varName);
    }
  });
  
  if (missingVars.length === 0) {
    console.log('✅ All required environment variables are set!');
  } else {
    console.log('❌ Missing environment variables:', missingVars);
  }
  
  if (placeholderVars.length === 0) {
    console.log('✅ No placeholder values found in environment variables!');
  } else {
    console.log('⚠️  Placeholder values found in:', placeholderVars);
  }
  
  console.log('\nEnvironment Configuration:');
  console.log('- PORT:', process.env.PORT);
  console.log('- NODE_ENV:', process.env.NODE_ENV);
  console.log('- FRONTEND_URL:', process.env.FRONTEND_URL);
  console.log('- JWT_SECRET length:', process.env.JWT_SECRET?.length || 0, 'characters');
}

// Run all tests
async function runTests() {
  console.log('🚀 EIRA Backend Test Suite\n');
  console.log('=' .repeat(50));
  
  testEnvVars();
  testJWT();
  await testMongoDB();
  
  console.log('\n' + '='.repeat(50));
  console.log('🏁 Test suite completed!');
  process.exit(0);
}

runTests().catch(console.error);
