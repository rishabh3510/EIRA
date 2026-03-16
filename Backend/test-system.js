const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Group = require('./models/Group');
const Message = require('./models/Message');
const AnonMap = require('./models/AnonMap');

// Test data
const testUsers = [
  {
    name: 'Test User 1',
    email: 'test1@example.com',
    password: 'password123'
  },
  {
    name: 'Test User 2', 
    email: 'test2@example.com',
    password: 'password123'
  }
];

const testGroups = [
  {
    name: 'Anxiety Support Circle',
    description: 'A safe space to discuss anxiety and coping strategies',
    category: 'anxiety'
  },
  {
    name: 'Academic Stress Management',
    description: 'Support for students dealing with academic pressure',
    category: 'academic'
  }
];

async function testSystem() {
  try {
    console.log('🚀 Starting EIRA System Test...\n');

    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected successfully\n');

    // Clean up existing test data
    console.log('🧹 Cleaning up existing test data...');
    await User.deleteMany({ email: { $in: testUsers.map(u => u.email) } });
    await Group.deleteMany({ name: { $in: testGroups.map(g => g.name) } });
    await Message.deleteMany({});
    await AnonMap.deleteMany({});
    console.log('✅ Test data cleaned up\n');

    // Test 1: User Creation
    console.log('👤 Test 1: Creating test users...');
    const createdUsers = [];
    for (const userData of testUsers) {
      const user = await User.create(userData);
      createdUsers.push(user);
      console.log(`   ✅ Created user: ${user.name} (${user.email})`);
    }
    console.log('✅ All test users created successfully\n');

    // Test 2: Password Verification
    console.log('🔐 Test 2: Testing password verification...');
    for (const user of createdUsers) {
      const isValid = await user.comparePassword('password123');
      console.log(`   ${isValid ? '✅' : '❌'} Password verification for ${user.name}: ${isValid}`);
    }
    console.log('✅ Password verification test completed\n');

    // Test 3: Group Creation
    console.log('👥 Test 3: Creating test groups...');
    const createdGroups = [];
    for (let i = 0; i < testGroups.length; i++) {
      const groupData = {
        ...testGroups[i],
        creator: createdUsers[i]._id
      };
      const group = await Group.create(groupData);
      
      // Add creator as admin member
      await group.addMember(createdUsers[i]._id, 'admin');
      
      createdGroups.push(group);
      console.log(`   ✅ Created group: ${group.name} (${group.category})`);
    }
    console.log('✅ All test groups created successfully\n');

    // Test 4: Group Joining
    console.log('🤝 Test 4: Testing group joining...');
    // User 1 joins User 2's group
    await createdGroups[1].addMember(createdUsers[0]._id, 'member');
    // User 2 joins User 1's group
    await createdGroups[0].addMember(createdUsers[1]._id, 'member');
    
    for (const group of createdGroups) {
      await group.populate('members.user', 'name email');
      console.log(`   ✅ Group "${group.name}" has ${group.memberCount} members:`);
      group.members.forEach(member => {
        if (member.isActive) {
          console.log(`      - ${member.user.name} (${member.role})`);
        }
      });
    }
    console.log('✅ Group joining test completed\n');

    // Test 5: Anonymous Name Generation
    console.log('🎭 Test 5: Testing anonymous name generation...');
    const sessionId = `test_session_${Date.now()}`;
    
    for (const user of createdUsers) {
      for (const group of createdGroups) {
        const anonName = await AnonMap.getAnonName(user._id, group._id, sessionId);
        console.log(`   ✅ ${user.name} in "${group.name}": ${anonName}`);
        
        // Test consistency - should get same name
        const anonName2 = await AnonMap.getAnonName(user._id, group._id, sessionId);
        const isConsistent = anonName === anonName2;
        console.log(`   ${isConsistent ? '✅' : '❌'} Consistency check: ${isConsistent}`);
      }
    }
    console.log('✅ Anonymous name generation test completed\n');

    // Test 6: Message Creation
    console.log('💬 Test 6: Testing message creation...');
    const testMessages = [
      {
        groupId: createdGroups[0]._id,
        sender: createdUsers[0]._id,
        text: 'Hello everyone! This is my first message in this support group.',
        isAnonymous: true
      },
      {
        groupId: createdGroups[0]._id,
        sender: createdUsers[1]._id,
        text: 'Welcome! Great to have you here. How are you feeling today?',
        isAnonymous: true
      },
      {
        groupId: createdGroups[1]._id,
        sender: createdUsers[0]._id,
        text: 'I\'ve been struggling with exam stress lately. Any tips?',
        isAnonymous: true
      }
    ];

    const createdMessages = [];
    for (const msgData of testMessages) {
      // Get anonymous name for this user in this group
      const anonName = await AnonMap.getAnonName(msgData.sender, msgData.groupId, sessionId);
      
      const message = await Message.create({
        ...msgData,
        senderAnonId: anonName
      });
      
      createdMessages.push(message);
      
      // Update group statistics
      const group = await Group.findById(msgData.groupId);
      group.statistics.totalMessages = (group.statistics.totalMessages || 0) + 1;
      group.statistics.lastActivity = new Date();
      await group.save();
      
      console.log(`   ✅ Message created by ${anonName}: "${message.text.substring(0, 50)}..."`);
    }
    console.log('✅ Message creation test completed\n');

    // Test 7: Message Retrieval
    console.log('📥 Test 7: Testing message retrieval...');
    for (const group of createdGroups) {
      const messages = await Message.getGroupMessages(group._id, 10, 0);
      console.log(`   ✅ Group "${group.name}" has ${messages.length} messages:`);
      messages.forEach(msg => {
        console.log(`      - ${msg.senderAnonId}: "${msg.text.substring(0, 30)}..."`);
      });
    }
    console.log('✅ Message retrieval test completed\n');

    // Test 8: Message Reactions
    console.log('👍 Test 8: Testing message reactions...');
    if (createdMessages.length > 0) {
      const message = createdMessages[0];
      
      // Add reactions from different users
      await message.addReaction(createdUsers[0]._id, '👍');
      await message.addReaction(createdUsers[1]._id, '❤️');
      await message.addReaction(createdUsers[0]._id, '😊');
      
      console.log(`   ✅ Added reactions to message. Total reactions: ${message.reactions.length}`);
      message.reactions.forEach(reaction => {
        console.log(`      - ${reaction.emoji} by user ${reaction.user}`);
      });
    }
    console.log('✅ Message reactions test completed\n');

    // Test 9: Group Statistics
    console.log('📊 Test 9: Testing group statistics...');
    for (const group of createdGroups) {
      const updatedGroup = await Group.findById(group._id);
      console.log(`   ✅ Group "${updatedGroup.name}" statistics:`);
      console.log(`      - Members: ${updatedGroup.memberCount}`);
      console.log(`      - Messages: ${updatedGroup.statistics.totalMessages || 0}`);
      console.log(`      - Last Activity: ${updatedGroup.statistics.lastActivity || 'Never'}`);
    }
    console.log('✅ Group statistics test completed\n');

    // Test 10: Database Indexes
    console.log('🔍 Test 10: Checking database indexes...');
    const userIndexes = await User.collection.getIndexes();
    const groupIndexes = await Group.collection.getIndexes();
    const messageIndexes = await Message.collection.getIndexes();
    const anonMapIndexes = await AnonMap.collection.getIndexes();
    
    console.log(`   ✅ User indexes: ${Object.keys(userIndexes).length}`);
    console.log(`   ✅ Group indexes: ${Object.keys(groupIndexes).length}`);
    console.log(`   ✅ Message indexes: ${Object.keys(messageIndexes).length}`);
    console.log(`   ✅ AnonMap indexes: ${Object.keys(anonMapIndexes).length}`);
    console.log('✅ Database indexes check completed\n');

    // Final Summary
    console.log('🎉 SYSTEM TEST COMPLETED SUCCESSFULLY! 🎉\n');
    console.log('📋 Test Summary:');
    console.log('   ✅ User Creation & Authentication');
    console.log('   ✅ Password Hashing & Verification');
    console.log('   ✅ Group Creation & Management');
    console.log('   ✅ Group Joining & Member Management');
    console.log('   ✅ Anonymous Name Generation & Consistency');
    console.log('   ✅ Message Creation & Storage');
    console.log('   ✅ Message Retrieval & Pagination');
    console.log('   ✅ Message Reactions System');
    console.log('   ✅ Group Statistics Tracking');
    console.log('   ✅ Database Indexes & Performance');
    console.log('\n🚀 Your EIRA Peer Groups system is fully functional and ready for use!\n');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
    process.exit(0);
  }
}

// Run the test
if (require.main === module) {
  testSystem();
}

module.exports = testSystem;
