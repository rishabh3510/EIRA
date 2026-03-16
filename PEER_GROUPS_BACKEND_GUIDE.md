# 🚀 EIRA Peer Groups Backend - Complete Setup Guide

## 📋 Overview

The EIRA Peer Groups backend is a complete Node.js + Express.js + MongoDB + Socket.io solution that provides:

- ✅ **User Authentication** with JWT
- ✅ **Peer Group Management** (create, join, leave)
- ✅ **Real-time Anonymous Chat** with Socket.io
- ✅ **Anonymous ID System** for privacy
- ✅ **Message Storage** in MongoDB
- ✅ **Group Statistics** and analytics
- ✅ **Moderation Features** (report, react to messages)

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: MongoDB + Mongoose
- **Real-time**: Socket.io
- **Authentication**: JWT + bcrypt
- **Security**: Helmet, CORS, Rate Limiting

## 📁 Project Structure

```
Backend/
├── server.js                 # Main server file
├── config/
│   └── db.js                 # Database configuration
├── models/
│   ├── User.js              # User model
│   ├── Group.js             # Group model (with embedded messages)
│   ├── Message.js           # Separate message model for scalability
│   └── AnonMap.js           # Anonymous ID mapping
├── routes/
│   ├── authRoutes.js        # Authentication routes
│   ├── groupRoutes.js       # Group management routes
│   └── chatRoutes.js        # Chat/message routes
├── controllers/
│   ├── authController.js    # Auth logic
│   ├── groupController.js   # Group management logic
│   └── chatController.js    # Chat/message logic
├── middleware/
│   ├── auth.js              # JWT authentication middleware
│   └── errorHandler.js      # Error handling middleware
├── socket/
│   └── socketHandler.js     # Socket.io real-time chat
└── .env                     # Environment variables
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd Backend
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Update the `.env` file with your configuration:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eira?retryWrites=true&w=majority

# JWT Secret (Generate a strong secret!)
JWT_SECRET=your_super_secure_jwt_secret_key_here

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Start the Server

```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Groups
- `GET /api/groups` - Get all groups (with filtering)
- `POST /api/groups` - Create new group
- `GET /api/groups/:id` - Get specific group details
- `POST /api/groups/:id/join` - Join a group
- `POST /api/groups/:id/leave` - Leave a group
- `GET /api/groups/my-groups` - Get user's groups

### Chat/Messages
- `GET /api/chat/groups/:groupId/messages` - Get group messages
- `POST /api/chat/groups/:groupId/messages` - Send message to group
- `PUT /api/chat/messages/:messageId` - Edit message
- `DELETE /api/chat/messages/:messageId` - Delete message
- `POST /api/chat/messages/:messageId/react` - React to message
- `POST /api/chat/messages/:messageId/report` - Report message

## 🔌 Socket.io Events

### Client → Server Events

```javascript
// Join user's groups
socket.emit('join-groups');

// Join specific group
socket.emit('join-group', groupId);

// Send message
socket.emit('send-group-message', {
  groupId: 'group_id',
  content: 'Hello everyone!',
  isAnonymous: true,
  messageType: 'text'
});

// React to message
socket.emit('react-to-message', {
  groupId: 'group_id',
  messageId: 'message_id',
  emoji: '👍'
});

// Typing indicators
socket.emit('typing-start', { groupId: 'group_id' });
socket.emit('typing-stop', { groupId: 'group_id' });
```

### Server → Client Events

```javascript
// New message received
socket.on('new-group-message', (data) => {
  console.log('New message:', data.message);
});

// User joined group
socket.on('user-joined-group', (data) => {
  console.log('User joined:', data.userName);
});

// Message reaction updated
socket.on('message-reaction-updated', (data) => {
  console.log('Reactions updated:', data.reactions);
});

// Typing indicators
socket.on('user-typing', (data) => {
  console.log(`${data.userName} is typing...`);
});

// Error handling
socket.on('error', (error) => {
  console.error('Socket error:', error.message);
});
```

## 🎭 Anonymous System

The backend implements a sophisticated anonymous ID system:

1. **Consistent Anonymous Names**: Each user gets the same anonymous name within a group session
2. **Session-based**: Anonymous names expire after 24 hours of inactivity
3. **Group-specific**: Different anonymous names for different groups
4. **Privacy-first**: Real user information is never exposed in anonymous mode

### Anonymous Name Generation
- Format: `BraveHeart123`, `WiseSpirit456`, etc.
- Combines: Adjective + Noun + Number
- Ensures uniqueness within each group

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: Prevents API abuse
- **CORS Protection**: Configurable cross-origin requests
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Secure error responses

## 📊 Database Models

### User Model
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: 'user' | 'counselor' | 'admin',
  avatar: String,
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
  creator: ObjectId (User),
  members: [{ user: ObjectId, role: String, joinedAt: Date }],
  settings: {
    isPrivate: Boolean,
    maxMembers: Number,
    allowAnonymous: Boolean
  },
  statistics: {
    totalMessages: Number,
    activeMembers: Number,
    lastActivity: Date
  }
}
```

### Message Model
```javascript
{
  groupId: ObjectId (Group),
  sender: ObjectId (User),
  senderAnonId: String,
  text: String,
  isAnonymous: Boolean,
  messageType: 'text' | 'image' | 'file',
  reactions: [{ user: ObjectId, emoji: String }],
  isReported: Boolean,
  timestamp: Date
}
```

## 🌐 Frontend Integration

### Socket.io Client Setup

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: {
    token: localStorage.getItem('token')
  }
});

// Join groups on connection
socket.on('connect', () => {
  socket.emit('join-groups');
});

// Listen for new messages
socket.on('new-group-message', (data) => {
  setMessages(prev => [...prev, data.message]);
});
```

### API Integration Example

```javascript
// Join a group
const joinGroup = async (groupId) => {
  const response = await fetch(`http://localhost:5000/api/groups/${groupId}/join`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  const data = await response.json();
  if (data.success) {
    console.log('Joined group successfully!');
  }
};

// Get group messages
const getMessages = async (groupId) => {
  const response = await fetch(`http://localhost:5000/api/chat/groups/${groupId}/messages`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const data = await response.json();
  return data.data; // Array of messages
};
```

## 🧪 Testing

### Test User Registration
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Test Group Creation
```bash
curl -X POST http://localhost:5000/api/groups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Test Support Group",
    "description": "A test group for peer support",
    "category": "general"
  }'
```

## 🔧 Production Deployment

### Environment Variables for Production
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://prod_user:secure_password@cluster.mongodb.net/eira_prod
JWT_SECRET=super_secure_production_jwt_secret_key
FRONTEND_URL=https://your-frontend-domain.com
PORT=5000
```

### PM2 Deployment
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name "eira-backend"

# Monitor
pm2 monit

# Auto-restart on server reboot
pm2 startup
pm2 save
```

## 📈 Monitoring & Analytics

The backend includes built-in analytics:
- Group member counts
- Message statistics
- User activity tracking
- Last activity timestamps

## 🆘 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Check MONGODB_URI in .env
   - Ensure MongoDB cluster is accessible
   - Verify network access and IP whitelist

2. **JWT Authentication Fails**
   - Check JWT_SECRET is set
   - Verify token format in frontend
   - Check token expiration

3. **Socket.io Connection Issues**
   - Verify CORS settings
   - Check authentication token
   - Ensure frontend URL matches FRONTEND_URL

4. **Messages Not Saving**
   - Check MongoDB connection
   - Verify user is group member
   - Check message length limits

### Debug Mode
```bash
DEBUG=* npm run dev
```

## 📞 Support

For issues or questions:
- Check the logs: `tail -f logs/error.log`
- Enable debug mode for detailed logging
- Review API responses for error messages

## 🎉 Features Summary

✅ **Complete Authentication System**
✅ **Real-time Anonymous Chat**
✅ **Group Management (Create/Join/Leave)**
✅ **Message Storage & History**
✅ **Anonymous ID Mapping**
✅ **Message Reactions & Reporting**
✅ **Typing Indicators**
✅ **Security & Rate Limiting**
✅ **Scalable Architecture**
✅ **Production Ready**

The backend is fully functional and ready to support your peer groups feature with real-time anonymous chat capabilities!
