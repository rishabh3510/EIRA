const mongoose = require('mongoose');
const { DailyMoodQuiz, DailyMoodResponse } = require('./models/DailyMoodQuiz');
require('dotenv').config();

async function testDailyMoodSystem() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    // Test 1: Generate today's quiz
    console.log('\n📝 Testing quiz generation...');
    const todaysQuiz = await DailyMoodQuiz.getTodaysQuiz();
    console.log(`✅ Generated quiz for ${todaysQuiz.date}`);
    console.log(`   Questions: ${todaysQuiz.questions.length}`);
    console.log(`   First question: ${todaysQuiz.questions[0].question}`);

    // Test 2: Test mood analysis
    console.log('\n🧠 Testing mood analysis...');
    const testScores = [20, 15, 10, 5, 0];
    testScores.forEach(score => {
      const analysis = DailyMoodResponse.analyzeMood(score, 24);
      console.log(`   Score ${score}/24 → ${analysis.mood} (${analysis.color})`);
    });

    // Test 3: Check if models are properly indexed
    console.log('\n📊 Checking database indexes...');
    const quizIndexes = await DailyMoodQuiz.collection.getIndexes();
    const responseIndexes = await DailyMoodResponse.collection.getIndexes();
    console.log(`   DailyMoodQuiz indexes: ${Object.keys(quizIndexes).length}`);
    console.log(`   DailyMoodResponse indexes: ${Object.keys(responseIndexes).length}`);

    console.log('\n🎉 All tests passed! Daily Mood Quiz system is ready.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📝 Database connection closed');
  }
}

// Run the test
testDailyMoodSystem();
