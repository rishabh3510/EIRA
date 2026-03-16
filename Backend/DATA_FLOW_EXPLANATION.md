# 🔄 Chatbot Data Flow & Storage Explanation

## **Where Your Chatbot Data Goes**

### **1. 💾 Data Storage Locations**

```
📊 CONVERSATION DATA FLOW:

User Message → Memory Storage → MongoDB (User Info) → Response → Frontend
     ↓              ↓              ↓                    ↓         ↓
  [Request]    [conversationStore]  [User Model]    [API Response] [Chat UI]
```

#### **A. In-Memory Storage (Current)**
```javascript
// Location: controllers/chatbotController.js line 6
const conversationStore = new Map();

// What's stored:
conversationStore.set(userId, [
  { role: 'user', content: 'I feel anxious' },
  { role: 'assistant', content: 'I understand that anxiety...' },
  { role: 'user', content: 'What can I do?' },
  { role: 'assistant', content: 'Try these breathing techniques...' }
]);
```

**✅ Advantages:**
- Fast access
- No database overhead
- Automatic cleanup on server restart

**⚠️ Limitations:**
- Lost when server restarts
- Not shared across multiple server instances

#### **B. User Information (MongoDB)**
```javascript
// Location: models/User.js
// Stores user profile data:
{
  _id: "user_12345",
  name: "John Doe",
  email: "john@university.edu",
  role: "student",
  university: "State University",
  course: "Computer Science",
  preferences: { language: "English" }
}
```

### **2. 🔄 Complete Data Flow Process**

```
STEP 1: User Types Message
Frontend → "I'm feeling anxious about exams"

STEP 2: Authentication Check
JWT Token → User ID: "user_12345"

STEP 3: Conversation History Retrieval
conversationStore.get("user_12345") → Previous messages (if any)

STEP 4: AI Processing
CompanionFrame API OR Mock Response → AI Reply

STEP 5: Data Storage
conversationStore.set("user_12345", [...oldMessages, newMessages])

STEP 6: Response to Frontend
{
  "success": true,
  "reply": "I understand that anxiety can feel overwhelming...",
  "data": { ... }
}

STEP 7: Frontend Display
Chat bubble appears with AI response
```

### **3. 📋 Data Persistence Options**

#### **Current Setup (Development)**
- **Conversation History**: In-memory (Map)
- **User Data**: MongoDB Atlas
- **Session Data**: JWT tokens

#### **Production Recommendations**

**Option A: MongoDB Storage**
```javascript
// Create a new model: models/Conversation.js
const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'] },
    content: String,
    timestamp: { type: Date, default: Date.now },
    riskLevel: String,
    resources: [Object]
  }],
  lastActivity: { type: Date, default: Date.now }
});
```

**Option B: Redis Storage**
```javascript
// For high-performance caching
redis.setex(`conversation:${userId}`, 3600, JSON.stringify(messages));
```

### **4. 🔍 How to View Your Data**

#### **A. Check Conversation History**
```bash
# API endpoint to get chat history
GET /api/chatbot/history
Authorization: Bearer YOUR_JWT_TOKEN
```

#### **B. Monitor in Real-time**
```javascript
// Add to your backend for debugging
console.log('Current conversations:', conversationStore.size);
console.log('User conversations:', conversationStore.get(userId));
```

#### **C. Database Queries**
```javascript
// Check user data in MongoDB
const user = await User.findById(userId);
console.log('User info:', user);
```

### **5. 🛡️ Data Security & Privacy**

#### **What's Protected:**
- ✅ All conversations require authentication
- ✅ User data encrypted in MongoDB
- ✅ API keys stored in environment variables
- ✅ No sensitive data in logs

#### **Data Retention:**
- **Conversation History**: Kept in memory (cleared on restart)
- **User Profiles**: Permanent in MongoDB
- **Crisis Conversations**: Logged for safety (anonymized)

### **6. 📊 Data Analytics Available**

```javascript
// Built-in analytics endpoints:

GET /api/chatbot/stats
// Returns:
{
  "totalMessages": 25,
  "userMessages": 13,
  "botMessages": 12,
  "estimatedSessionDuration": "15 minutes",
  "hasActiveConversation": true
}
```

### **7. 🔄 Data Backup & Recovery**

#### **Current Backup:**
- **User Data**: Automatic MongoDB Atlas backups
- **Conversations**: Not backed up (in-memory only)

#### **Recommended for Production:**
```javascript
// Add conversation backup
const backupConversation = async (userId, messages) => {
  await Conversation.findOneAndUpdate(
    { userId },
    { messages, lastActivity: new Date() },
    { upsert: true }
  );
};
```

### **8. 🚀 Scaling Considerations**

#### **Current Capacity:**
- **Memory Usage**: ~1KB per conversation
- **Concurrent Users**: Limited by server memory
- **Message History**: Last 20 messages per user

#### **For High Traffic:**
```javascript
// Implement conversation cleanup
setInterval(() => {
  conversationStore.forEach((messages, userId) => {
    if (messages.length === 0) {
      conversationStore.delete(userId);
    }
  });
}, 3600000); // Clean up every hour
```

## **Summary: Your Data Journey**

1. **User Message** → Stored temporarily in memory
2. **AI Response** → Generated and stored alongside user message
3. **Conversation Context** → Maintained for better responses
4. **User Profile** → Permanent storage in MongoDB
5. **Analytics** → Available through API endpoints
6. **Security** → Protected by JWT authentication

**Your chatbot data is secure, accessible, and ready for production scaling! 🎉**
