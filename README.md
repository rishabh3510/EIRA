# 🌟 EIRA - Student Mental Health Support System

## 🚀 Complete Peer Groups System with Real-time Anonymous Chat

EIRA is a comprehensive mental health support platform designed specifically for students. This implementation includes a fully functional **Peer Groups** system where users can create groups, join existing ones, and chat anonymously in real-time.

## ✨ Key Features

### 🎭 Anonymous Chat System
- **Real-time messaging** with Socket.io
- **Anonymous identities** (e.g., "BraveHeart123", "WiseSpirit456")
- **Session-based anonymity** - consistent names within groups
- **Privacy-first approach** - no real names exposed in anonymous mode

### 👥 Group Management
- **Create new peer groups** with categories
- **Join existing groups** with one click
- **Group statistics** (member count, message count, last activity)
- **Category filtering** (Anxiety, Depression, Academic, etc.)

### 🔐 Security & Authentication
- **JWT-based authentication**
- **Secure password hashing** with bcrypt
- **Rate limiting** to prevent abuse
- **Input validation** and sanitization

### 📱 Real-time Features
- **Live chat** with typing indicators
- **Message reactions** (👍, ❤️, 😊)
- **Online user presence**
- **Message reporting** system

## 🛠️ Tech Stack

### Backend
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **Socket.io** for real-time communication
- **JWT** for authentication
- **bcrypt** for password security

### Frontend
- **Next.js 16** + **React 19**
- **Socket.io-client** for real-time features
- **CSS Modules** for styling
- **React Icons** for UI elements

## 📁 Project Structure

```
EIRA Prototype/
├── Backend/                     # Node.js Backend
│   ├── server.js               # Main server file
│   ├── models/                 # Database models
│   │   ├── User.js            # User model
│   │   ├── Group.js           # Group model
│   │   ├── Message.js         # Message model
│   │   └── AnonMap.js         # Anonymous mapping
│   ├── routes/                # API routes
│   │   ├── authRoutes.js      # Authentication
│   │   ├── groupRoutes.js     # Group management
│   │   └── chatRoutes.js      # Chat/messaging
│   ├── controllers/           # Business logic
│   ├── middleware/            # Auth & error handling
│   ├── socket/                # Socket.io handlers
│   └── .env                   # Environment variables
├── Frontend/                   # Next.js Frontend
│   ├── app/
│   │   ├── components/
│   │   │   └── PeerGroup/     # Peer groups UI
│   │   │       ├── page.js    # Main groups page
│   │   │       ├── ChatRoom.js # Real-time chat
│   │   │       └── *.module.css
│   │   └── page.js            # Home page
│   └── package.json
├── start-dev.bat              # Development startup script
├── install-dependencies.bat   # Dependencies installer
└── README.md                  # This file
```

## 🚀 Quick Start Guide

### 1. Install Dependencies

Run the automated installer:
```bash
# Windows
install-dependencies.bat

# Or manually:
cd Backend && npm install
cd ../Frontend && npm install
```

### 2. Environment Setup

Copy and configure the environment file:
```bash
cd Backend
cp .env.example .env
```

Update `.env` with your configuration:
```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eira

# JWT Secret (Generate a strong secret!)
JWT_SECRET=your_super_secure_jwt_secret_key_here

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Start Development Servers

Use the automated startup script:
```bash
# Windows
start-dev.bat

# Or manually:
# Terminal 1 - Backend
cd Backend && npm run dev

# Terminal 2 - Frontend
cd Frontend && npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/health

## 🎯 How to Use the Peer Groups System

### For Users:

1. **Register/Login** to your account
2. **Browse Groups** by category (Anxiety, Academic, General, etc.)
3. **Join Groups** that interest you
4. **Start Chatting** anonymously with other members
5. **React to Messages** with emojis
6. **Report Inappropriate Content** if needed

### For Developers:

1. **API Endpoints** are documented in `API_DOCUMENTATION.md`
2. **Socket Events** are listed in `PEER_GROUPS_BACKEND_GUIDE.md`
3. **Database Models** are in the `Backend/models/` folder
4. **Frontend Components** are in `Frontend/app/components/PeerGroup/`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Groups
- `GET /api/groups` - Get all groups (with filtering)
- `POST /api/groups` - Create new group
- `POST /api/groups/:id/join` - Join a group
- `GET /api/groups/my-groups` - Get user's groups

### Chat
- `GET /api/chat/groups/:groupId/messages` - Get messages
- `POST /api/chat/groups/:groupId/messages` - Send message
- `POST /api/chat/messages/:messageId/react` - React to message

## 🔌 Socket.io Events

### Client Events
```javascript
// Join group chat
socket.emit('join-group', groupId);

// Send message
socket.emit('send-group-message', {
  groupId: 'group_id',
  content: 'Hello everyone!',
  isAnonymous: true
});

// React to message
socket.emit('react-to-message', {
  groupId: 'group_id',
  messageId: 'message_id',
  emoji: '👍'
});
```

### Server Events
```javascript
// New message received
socket.on('new-group-message', (data) => {
  console.log('New message:', data.message);
});

// User typing indicator
socket.on('user-typing', (data) => {
  console.log(`${data.userName} is typing...`);
});
```

## 🎭 Anonymous System Details

### How It Works:
1. **Unique Anonymous Names**: Each user gets a consistent anonymous name per group
2. **Session-Based**: Names expire after 24 hours of inactivity
3. **Privacy Protection**: Real user information is never exposed
4. **Group-Specific**: Different anonymous names for different groups

### Name Generation:
- **Format**: Adjective + Noun + Number
- **Examples**: "BraveHeart123", "WiseSpirit456", "CalmMind789"
- **Uniqueness**: Ensured within each group

## 🔐 Security Features

- ✅ **JWT Authentication** with secure tokens
- ✅ **Password Hashing** with bcrypt + salt
- ✅ **Rate Limiting** to prevent API abuse
- ✅ **CORS Protection** for cross-origin requests
- ✅ **Input Validation** and sanitization
- ✅ **Error Handling** with secure responses
- ✅ **Anonymous Privacy** protection

## 📊 Database Schema

### User Model
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: 'user' | 'counselor' | 'admin',
  preferences: Object,
  isActive: Boolean
}
```

### Group Model
```javascript
{
  name: String,
  description: String,
  category: String,
  creator: ObjectId,
  members: [{ user: ObjectId, role: String }],
  settings: { isPrivate: Boolean, maxMembers: Number },
  statistics: { totalMessages: Number, lastActivity: Date }
}
```

### Message Model
```javascript
{
  groupId: ObjectId,
  sender: ObjectId,
  senderAnonId: String,
  text: String,
  isAnonymous: Boolean,
  reactions: [{ user: ObjectId, emoji: String }],
  timestamp: Date
}
```

## 🧪 Testing

### Manual Testing:
1. **User Registration**: Create test accounts
2. **Group Creation**: Create different category groups
3. **Group Joining**: Join groups with different users
4. **Real-time Chat**: Send messages and verify real-time delivery
5. **Anonymous System**: Verify anonymous names are consistent
6. **Reactions**: Test message reactions
7. **Reporting**: Test message reporting system

### API Testing:
```bash
# Test user registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Test group creation
curl -X POST http://localhost:5000/api/groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Group","description":"A test group","category":"general"}'
```

## 🚀 Production Deployment

### Environment Variables:
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://prod_user:password@cluster.mongodb.net/eira_prod
JWT_SECRET=super_secure_production_jwt_secret
FRONTEND_URL=https://your-domain.com
```

### Using PM2:
```bash
# Install PM2
npm install -g pm2

# Start backend
cd Backend && pm2 start server.js --name "eira-backend"

# Build and start frontend
cd Frontend && npm run build && pm2 start npm --name "eira-frontend" -- start
```

## 📈 Features Implemented

### ✅ Core Features
- [x] User authentication (register/login)
- [x] Group creation and management
- [x] Group joining/leaving
- [x] Real-time anonymous chat
- [x] Message storage and history
- [x] Anonymous ID system
- [x] Message reactions
- [x] Message reporting
- [x] Typing indicators
- [x] Online user presence

### ✅ Technical Features
- [x] Socket.io real-time communication
- [x] MongoDB data persistence
- [x] JWT authentication
- [x] Rate limiting
- [x] Error handling
- [x] Input validation
- [x] CORS configuration
- [x] Environment configuration

### ✅ UI/UX Features
- [x] Responsive design
- [x] Real-time chat interface
- [x] Group browsing and filtering
- [x] Modal dialogs
- [x] Loading states
- [x] Error messages
- [x] Success notifications

## 🆘 Troubleshooting

### Common Issues:

1. **MongoDB Connection Error**
   - Check `MONGODB_URI` in `.env`
   - Ensure MongoDB cluster is accessible
   - Verify IP whitelist settings

2. **Socket.io Connection Failed**
   - Check if backend server is running
   - Verify CORS settings
   - Check authentication token

3. **Messages Not Sending**
   - Ensure user is logged in
   - Check if user is a group member
   - Verify message length (max 1000 chars)

4. **Anonymous Names Not Working**
   - Check AnonMap model implementation
   - Verify session ID generation
   - Check database connection

### Debug Mode:
```bash
# Enable debug logging
DEBUG=* npm run dev
```

## 📞 Support & Documentation

- **Backend Guide**: `PEER_GROUPS_BACKEND_GUIDE.md`
- **API Documentation**: `API_DOCUMENTATION.md`
- **Setup Guide**: `PEER_GROUPS_SETUP_GUIDE.md`
- **Environment Template**: `Backend/.env.example`

## 🎉 Success! 

Your EIRA Peer Groups system is now fully functional with:

- ✅ **Real-time anonymous chat**
- ✅ **Group management system**
- ✅ **Secure authentication**
- ✅ **MongoDB data storage**
- ✅ **Socket.io real-time features**
- ✅ **Production-ready architecture**

The system is ready for development, testing, and deployment. Users can now create peer groups, join existing ones, and chat anonymously in real-time while maintaining their privacy and security.

---

**Built with ❤️ for student mental health support**
