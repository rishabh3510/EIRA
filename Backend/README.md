# EIRA Backend - Student Mental Health Support System

A comprehensive Node.js + Express.js + MongoDB backend for EIRA, a mental health support platform for students.

## 🚀 Features

### Core Functionality
- **User Authentication** - JWT-based auth with role management (user, counselor, admin)
- **Journal System** - CRUD operations with AI analysis and mood tracking
- **AI Chatbot** - OpenAI-powered mental health support assistant
- **Peer Groups** - Real-time anonymous chat with Socket.io
- **Wellness Games** - Interactive mental health activities with progress tracking
- **Quiz System** - Mental health assessments with AI-generated feedback
- **Appointment Booking** - Counselor scheduling with reminders
- **Support System** - Ticket management and SOS alerts
- **Analytics Dashboard** - Comprehensive reporting for counselors/admins

### Technical Features
- **File Upload** - Cloudinary integration for avatars and attachments
- **Email Service** - Automated emails for verification, reminders, and alerts
- **PDF Generation** - Export journals and reports
- **Real-time Communication** - Socket.io for group chat and notifications
- **Risk Assessment** - AI-powered crisis detection and escalation
- **Data Privacy** - Secure handling of sensitive mental health data

## 🛠 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication:** JWT + bcrypt
- **Real-time:** Socket.io
- **AI Integration:** OpenAI API
- **File Storage:** Cloudinary
- **Email:** Nodemailer
- **PDF Generation:** PDFKit
- **Validation:** Joi + express-validator
- **Security:** Helmet, CORS, Rate Limiting

## 📁 Project Structure

```
Backend/
├── controllers/          # Route controllers
│   ├── authController.js
│   ├── userController.js
│   ├── journalController.js
│   ├── chatbotController.js
│   ├── groupController.js
│   ├── quizController.js
│   ├── wellnessController.js
│   ├── appointmentController.js
│   ├── supportController.js
│   └── analyticsController.js
├── models/              # Mongoose schemas
│   ├── User.js
│   ├── Journal.js
│   ├── Group.js
│   ├── Quiz.js
│   ├── WellnessGame.js
│   ├── Appointment.js
│   └── SupportTicket.js
├── routes/              # API routes
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── journalRoutes.js
│   ├── chatbotRoutes.js
│   ├── groupRoutes.js
│   ├── quizRoutes.js
│   ├── wellnessRoutes.js
│   ├── appointmentRoutes.js
│   ├── supportRoutes.js
│   ├── analyticsRoutes.js
│   └── adminRoutes.js
├── middleware/          # Custom middleware
│   ├── auth.js
│   └── errorHandler.js
├── services/            # Business logic
│   └── aiService.js
├── utils/               # Utility functions
│   ├── validation.js
│   ├── email.js
│   ├── cloudinary.js
│   └── pdfGenerator.js
├── socket/              # Socket.io handlers
│   └── socketHandler.js
├── server.js            # Main server file
├── package.json
└── README.md
```

## 🔧 Installation & Setup

### Prerequisites
- Node.js (v16+)
- MongoDB Atlas account
- Cloudinary account (for file uploads)
- OpenAI API key (for AI features)
- Email service credentials

### Environment Variables
Create a `.env` file based on `.env.example`:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eira_db

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=https://your-frontend-name.vercel.app

# OpenAI API
OPENAI_API_KEY=your_openai_api_key_here

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Emergency Contacts
EMERGENCY_EMAIL=counselor@eira.com
EMERGENCY_PHONE=+1234567890
```

### Installation Steps

1. **Clone and Install Dependencies**
```bash
cd Backend
npm install
```

2. **Set up Environment Variables**
```bash
cp .env.example .env
# Edit .env with your actual credentials
```

3. **Start Development Server**
```bash
npm run dev
```

4. **Start Production Server**
```bash
npm start
```

## 📚 API Documentation

### Base URL
```
Development: http://localhost:5000/api
Production: https://your-backend-url.com/api
```

### Authentication
All protected routes require JWT token in header:
```
Authorization: Bearer <token>
```

### Main Endpoints

#### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `POST /auth/forgot-password` - Password reset request
- `PUT /auth/reset-password/:token` - Reset password
- `GET /auth/verify-email/:token` - Email verification

#### Users
- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update profile
- `PUT /users/change-password` - Change password
- `POST /users/avatar` - Upload avatar
- `GET /users/stats` - User statistics

#### Journal
- `GET /journal` - Get journal entries
- `POST /journal` - Create journal entry
- `GET /journal/:id` - Get single entry
- `PUT /journal/:id` - Update entry
- `DELETE /journal/:id` - Delete entry
- `GET /journal/stats/mood` - Mood statistics
- `GET /journal/prompts` - AI journal prompts
- `GET /journal/export` - Export as PDF

#### AI Chatbot
- `POST /chatbot/message` - Send message to AI
- `GET /chatbot/history` - Get chat history
- `DELETE /chatbot/history` - Clear history
- `GET /chatbot/starters` - Conversation starters
- `GET /chatbot/emergency-resources` - Emergency contacts

#### Groups
- `GET /groups` - Get all groups
- `POST /groups` - Create group
- `GET /groups/:id` - Get single group
- `PUT /groups/:id` - Update group
- `POST /groups/:id/join` - Join group
- `POST /groups/:id/leave` - Leave group

#### Quizzes
- `GET /quiz` - Get all quizzes
- `GET /quiz/:id` - Get single quiz
- `POST /quiz/:id/submit` - Submit quiz answers
- `GET /quiz/results` - Get user results
- `GET /quiz/categories` - Quiz categories

#### Wellness Games
- `GET /wellness/games` - Get all games
- `GET /wellness/games/:id` - Get single game
- `POST /wellness/games/:id/start` - Start game session
- `POST /wellness/games/:id/complete` - Complete session
- `GET /wellness/progress` - User progress
- `GET /wellness/activities` - AI activity suggestions

#### Appointments
- `GET /appointments` - Get appointments
- `POST /appointments` - Create appointment
- `GET /appointments/:id` - Get single appointment
- `PUT /appointments/:id/reschedule` - Reschedule
- `PUT /appointments/:id/cancel` - Cancel
- `PUT /appointments/:id/complete` - Mark complete
- `GET /appointments/available-slots` - Available time slots

#### Support
- `POST /support/tickets` - Create support ticket
- `GET /support/tickets` - Get tickets
- `GET /support/tickets/:id` - Get single ticket
- `POST /support/tickets/:id/messages` - Add message
- `POST /support/sos` - Submit SOS alert

#### Analytics (Counselor/Admin)
- `GET /analytics/dashboard` - Dashboard analytics
- `GET /analytics/engagement` - User engagement metrics
- `GET /analytics/export` - Export analytics data

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt with salt rounds
- **Rate Limiting** to prevent abuse
- **CORS Configuration** for cross-origin requests
- **Input Validation** and sanitization
- **SQL Injection Protection** via Mongoose
- **XSS Protection** with Helmet
- **Sensitive Data Encryption** for mental health information

## 🚨 Crisis Management

### Risk Detection
- **Keyword Analysis** for crisis indicators
- **AI-Powered Assessment** of journal entries and chat messages
- **Risk Level Classification** (low, medium, high, critical)
- **Automatic Escalation** for high-risk situations

### Emergency Response
- **SOS Alert System** for immediate help requests
- **Counselor Notifications** via email and dashboard alerts
- **Emergency Contact Integration** with user profiles
- **Crisis Resource Directory** with hotlines and services

## 📊 Monitoring & Analytics

### User Analytics
- Registration and engagement metrics
- Feature usage statistics
- Mood trends and patterns
- Risk assessment data

### System Analytics
- API performance monitoring
- Error tracking and logging
- Database query optimization
- Real-time user activity

## 🚀 Deployment

### Environment Setup
1. **MongoDB Atlas** - Set up cluster and configure connection
2. **Cloudinary** - Configure media storage
3. **OpenAI** - Set up API access for AI features
4. **Email Service** - Configure SMTP for notifications

### Deployment Platforms
- **Render** (Recommended)
- **Railway**
- **Heroku**
- **DigitalOcean App Platform**

### Deployment Steps
1. Set environment variables on hosting platform
2. Configure build and start commands
3. Set up domain and SSL certificates
4. Configure CORS for frontend domain
5. Test all API endpoints and integrations

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## 📝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the API documentation

## 🔮 Future Enhancements

- **Machine Learning Models** for better risk prediction
- **Video Call Integration** for remote counseling
- **Mobile App API** support
- **Advanced Analytics** with predictive insights
- **Multi-language Support** for diverse user base
- **Integration APIs** for external mental health tools

---

**EIRA Backend** - Empowering student mental health through technology 🌿
