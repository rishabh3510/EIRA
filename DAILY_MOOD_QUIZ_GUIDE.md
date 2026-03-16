# Daily Mood Quiz System - Implementation Guide

## 🎯 Overview

The Daily Mood Quiz System is a comprehensive psychological well-being assessment tool that allows users to take one quiz per day to track their emotional state and receive personalized insights and tips.

## 🏗️ Architecture

### Backend Components

#### 1. Models (`/Backend/models/DailyMoodQuiz.js`)

**DailyMoodQuiz Schema:**
- `date`: Unique date identifier (YYYY-MM-DD)
- `questions`: Array of 6 psychological assessment questions
- `isActive`: Quiz availability status
- `generatedAt`: Creation timestamp

**DailyMoodResponse Schema:**
- `user`: Reference to User model
- `quizDate`: Date of quiz completion
- `answers`: Array of user responses with scores
- `totalScore`: Calculated total score
- `moodResult`: Mood analysis with tips and color coding
- `aiAnalysis`: Optional AI-generated insights

#### 2. Controllers (`/Backend/controllers/dailyMoodController.js`)

**Key Functions:**
- `getTodaysQuiz()`: Fetches or generates today's quiz
- `submitDailyQuiz()`: Processes answers and analyzes mood
- `getMoodHistory()`: Retrieves user's historical data
- `getMoodAnalytics()`: Provides trend analysis
- `getDailyQuizStatus()`: Checks if user can take today's quiz

#### 3. Routes (`/Backend/routes/dailyMoodRoutes.js`)

**API Endpoints:**
- `GET /api/quiz/daily/today` - Get today's quiz
- `POST /api/quiz/daily/submit` - Submit quiz answers
- `GET /api/quiz/daily/status` - Check quiz availability
- `GET /api/quiz/daily/history` - Get mood history
- `GET /api/quiz/daily/analytics` - Get mood analytics

### Frontend Components

#### 1. Main Page (`/Frontend/app/daily-quiz/page.js`)

**Features:**
- Authentication check and redirect
- Quiz state management (loading, quiz, result, alreadyTaken, error)
- Question navigation with progress tracking
- Answer validation and submission
- Result display with mood analysis

#### 2. Components (`/Frontend/app/components/DailyQuiz/`)

**QuestionCard.js:**
- Displays individual questions with multiple choice options
- Progress bar and question numbering
- Radio button selection with visual feedback

**ResultCard.js:**
- Shows mood analysis with emoji and color coding
- Displays wellness score as percentage
- Lists personalized tips and AI insights
- Action buttons for history and navigation

#### 3. Mood History (`/Frontend/app/mood-history/page.js`)

**Features:**
- Historical mood tracking with analytics
- Trend analysis (improving/stable/declining)
- Mood distribution charts
- Period selection (7, 14, 30, 60, 90 days)
- Interactive mood timeline

## 🧠 Mood Analysis System

### Scoring Logic

Each question has 4-5 options scored from 0-4:
- **4 points**: Excellent state (e.g., "Very well rested")
- **3 points**: Good state (e.g., "Well rested")
- **2 points**: Neutral state (e.g., "Okay sleep")
- **1 point**: Poor state (e.g., "Poor sleep")
- **0 points**: Very poor state (e.g., "No sleep")

### Mood Categories

Based on percentage of maximum possible score (24 points):

| Percentage | Mood | Color | Description |
|------------|------|-------|-------------|
| 80-100% | Excellent | Green | Fantastic mood and energy |
| 65-79% | Good | Blue | Generally positive state |
| 45-64% | Neutral | Yellow | Balanced emotional state |
| 25-44% | Low | Red | Challenging day, needs support |
| 0-24% | Concerning | Dark Red | Requires immediate attention |

### Question Categories

1. **Mood**: Overall emotional state
2. **Sleep**: Sleep quality and rest
3. **Energy**: Physical and mental energy levels
4. **Stress**: Stress levels and management
5. **Productivity**: Accomplishment satisfaction
6. **Social**: Connection with others
7. **Anxiety**: Worry and nervousness levels

## 🔧 Setup Instructions

### Backend Setup

1. **Install Dependencies:**
```bash
cd Backend
npm install
```

2. **Environment Variables:**
Ensure `.env` contains:
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

3. **Start Backend:**
```bash
npm start
```

4. **Test the System:**
```bash
node test-daily-mood.js
```

### Frontend Setup

1. **Install Dependencies:**
```bash
cd Frontend
npm install
```

2. **Start Frontend:**
```bash
npm run dev
```

3. **Access the Application:**
- Main app: `http://localhost:3000`
- Daily Quiz: `http://localhost:3000/daily-quiz`
- Mood History: `http://localhost:3000/mood-history`

## 📱 User Flow

### First-Time User
1. User logs in/registers
2. Navigates to Daily Quiz via navbar or Quiz page
3. Takes 6-question assessment
4. Receives mood analysis and personalized tips
5. Can view mood history and trends

### Returning User
1. User accesses daily quiz
2. If already taken today: Shows previous results
3. If not taken: Presents new quiz
4. Can track progress in mood history

### Daily Reset
- New quiz automatically generated each day
- Users can only take one quiz per day
- Previous day's results remain accessible

## 🎨 UI/UX Features

### Visual Design
- **Gradient Backgrounds**: Purple-blue gradients for modern look
- **Color-Coded Moods**: Each mood has distinct color representation
- **Progress Indicators**: Visual progress bars and question counters
- **Responsive Design**: Mobile-friendly interface

### Interactive Elements
- **Smooth Animations**: Slide-in effects and hover states
- **Loading States**: Spinners and skeleton screens
- **Error Handling**: User-friendly error messages
- **Navigation**: Intuitive back/next buttons

### Accessibility
- **Keyboard Navigation**: Full keyboard support
- **Screen Reader Friendly**: Proper ARIA labels
- **High Contrast**: Clear visual hierarchy
- **Mobile Responsive**: Touch-friendly interface

## 🔒 Security Features

### Authentication
- JWT-based authentication required
- User session validation
- Automatic redirect for unauthenticated users

### Data Protection
- User responses linked to authenticated user only
- No sharing of personal mood data
- Secure API endpoints with proper authorization

### Privacy
- Anonymous mood analysis
- Optional AI insights
- User controls data sharing preferences

## 📊 Analytics & Insights

### Personal Analytics
- **Average Scores**: Track wellness trends over time
- **Mood Distribution**: Pie charts of mood frequencies
- **Trend Analysis**: Improving/stable/declining indicators
- **Historical Data**: Up to 90 days of history

### AI Enhancement (Optional)
- **Personalized Insights**: AI-generated observations
- **Strength Identification**: Positive pattern recognition
- **Concern Areas**: Areas needing attention
- **Recommendations**: Tailored wellness suggestions

## 🚀 Future Enhancements

### Planned Features
1. **Reminder Notifications**: Daily quiz reminders
2. **Mood Sharing**: Share with counselors/therapists
3. **Advanced Analytics**: Weekly/monthly reports
4. **Goal Setting**: Wellness improvement goals
5. **Integration**: Connect with other health apps

### AI Improvements
1. **Better Analysis**: More sophisticated mood interpretation
2. **Predictive Insights**: Forecast mood trends
3. **Personalized Questions**: Adaptive question selection
4. **Crisis Detection**: Automatic alerts for concerning patterns

## 🛠️ Technical Details

### Database Schema
- **Indexes**: Optimized for date and user queries
- **Validation**: Comprehensive data validation
- **Relationships**: Proper user-response linking
- **Performance**: Efficient aggregation queries

### API Design
- **RESTful**: Standard REST API conventions
- **Error Handling**: Consistent error responses
- **Rate Limiting**: Protection against abuse
- **Documentation**: Clear endpoint documentation

### Frontend Architecture
- **Component-Based**: Reusable React components
- **State Management**: Efficient state handling
- **Error Boundaries**: Graceful error handling
- **Performance**: Optimized rendering and loading

## 📞 Support & Troubleshooting

### Common Issues

1. **Quiz Not Loading:**
   - Check authentication status
   - Verify backend connection
   - Check browser console for errors

2. **Submission Fails:**
   - Ensure all questions are answered
   - Check network connectivity
   - Verify user authentication

3. **History Not Showing:**
   - Confirm user has taken previous quizzes
   - Check date range selection
   - Verify API connectivity

### Debug Commands

```bash
# Test backend connectivity
curl http://localhost:5000/health

# Test authentication
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:5000/api/quiz/daily/status

# Check database
node test-daily-mood.js
```

## 🎉 Conclusion

The Daily Mood Quiz System provides a comprehensive solution for daily emotional wellness tracking with:

- **User-Friendly Interface**: Intuitive and engaging design
- **Psychological Accuracy**: Evidence-based mood assessment
- **Personalized Insights**: Tailored feedback and recommendations
- **Progress Tracking**: Historical data and trend analysis
- **Security**: Protected user data and privacy
- **Scalability**: Ready for future enhancements

The system successfully integrates with the existing EIRA platform and provides valuable mental health monitoring capabilities for users seeking to track and improve their emotional well-being.
