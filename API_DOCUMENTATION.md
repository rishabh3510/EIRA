# EIRA Backend API Documentation

## 🔧 **Backend Setup Status: ✅ FIXED**

### Issues Resolved:
1. ✅ JWT Secret key configured with strong encryption
2. ✅ MongoDB connection working properly 
3. ✅ Frontend API endpoint corrected (`/api/auth/register`)
4. ✅ Required `name` field added to signup form
5. ✅ CORS configuration updated for localhost development

---

## 🚀 **Getting Started**

### Prerequisites
- Node.js (v16+)
- MongoDB Atlas account
- Environment variables configured

### Start the Backend Server
```bash
cd Backend
npm install
npm run dev  # For development with nodemon
# OR
npm start   # For production
```

The server will run on: `http://localhost:5000`

---

## 🔐 **Authentication APIs**

### Base URL: `http://localhost:5000/api/auth`

### 1. **User Registration**
- **Endpoint:** `POST /api/auth/register`
- **Description:** Register a new user account
- **Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com", 
  "password": "password123",
  "phone": "+1234567890",
  "role": "user" // Optional: "user", "counselor", "admin"
}
```
- **Success Response (201):**
```json
{
  "success": true,
  "message": "Registration successful! Please check your email for verification.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "avatar": "",
    "isEmailVerified": false,
    "preferences": {...}
  }
}
```

### 2. **User Login**
- **Endpoint:** `POST /api/auth/login`
- **Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```
- **Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "avatar": "",
    "isEmailVerified": true,
    "preferences": {...}
  }
}
```

### 3. **Get Current User**
- **Endpoint:** `GET /api/auth/me`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    // ... other user data
  }
}
```

### 4. **Logout**
- **Endpoint:** `POST /api/auth/logout`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### 5. **Forgot Password**
- **Endpoint:** `POST /api/auth/forgot-password`
- **Body:**
```json
{
  "email": "john@example.com"
}
```

### 6. **Reset Password**
- **Endpoint:** `PUT /api/auth/reset-password/:resettoken`
- **Body:**
```json
{
  "password": "newpassword123"
}
```

### 7. **Email Verification**
- **Endpoint:** `GET /api/auth/verify-email/:token`
- **Description:** Verify user email address

### 8. **Resend Verification Email**
- **Endpoint:** `POST /api/auth/resend-verification`
- **Headers:** `Authorization: Bearer <token>`

---

## 👤 **User Management APIs**

### Base URL: `http://localhost:5000/api/users`

### 1. **Get User Profile**
- **Endpoint:** `GET /api/users/profile`
- **Headers:** `Authorization: Bearer <token>`

### 2. **Update User Profile**
- **Endpoint:** `PUT /api/users/profile`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "name": "Updated Name",
  "phone": "+1234567890",
  "dateOfBirth": "1995-01-01",
  "gender": "male",
  "university": "MIT",
  "course": "Computer Science",
  "year": 3
}
```

---

## 📝 **Journal APIs**

### Base URL: `http://localhost:5000/api/journal`

### 1. **Create Journal Entry**
- **Endpoint:** `POST /api/journal`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "title": "My Day",
  "content": "Today was a good day...",
  "mood": "happy",
  "tags": ["work", "family"],
  "isPrivate": false
}
```

### 2. **Get Journal Entries**
- **Endpoint:** `GET /api/journal`
- **Headers:** `Authorization: Bearer <token>`
- **Query Parameters:**
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 10)
  - `mood`: Filter by mood
  - `tags`: Filter by tags

---

## 🤖 **Chatbot APIs**

### Base URL: `http://localhost:5000/api/chatbot`

### 1. **Send Message to Chatbot**
- **Endpoint:** `POST /api/chatbot/message`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "message": "I'm feeling anxious today",
  "context": "anxiety"
}
```

---

## 👥 **Group APIs**

### Base URL: `http://localhost:5000/api/groups`

### 1. **Get All Groups**
- **Endpoint:** `GET /api/groups`
- **Headers:** `Authorization: Bearer <token>`

### 2. **Join Group**
- **Endpoint:** `POST /api/groups/:groupId/join`
- **Headers:** `Authorization: Bearer <token>`

---

## 🏥 **Appointment APIs**

### Base URL: `http://localhost:5000/api/appointments`

### 1. **Book Appointment**
- **Endpoint:** `POST /api/appointments`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "counselorId": "counselor_id",
  "date": "2025-01-15",
  "time": "14:00",
  "type": "individual",
  "notes": "Anxiety management session"
}
```

### 2. **Get User Appointments**
- **Endpoint:** `GET /api/appointments`
- **Headers:** `Authorization: Bearer <token>`

---

## 🎯 **Quiz APIs**

### Base URL: `http://localhost:5000/api/quiz`

### 1. **Get Available Quizzes**
- **Endpoint:** `GET /api/quiz`
- **Headers:** `Authorization: Bearer <token>`

### 2. **Submit Quiz Response**
- **Endpoint:** `POST /api/quiz/:quizId/submit`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "answers": [
    {"questionId": "q1", "answer": "option1"},
    {"questionId": "q2", "answer": "option3"}
  ]
}
```

---

## 🌿 **Wellness APIs**

### Base URL: `http://localhost:5000/api/wellness`

### 1. **Get Wellness Resources**
- **Endpoint:** `GET /api/wellness/resources`
- **Headers:** `Authorization: Bearer <token>`

### 2. **Track Wellness Activity**
- **Endpoint:** `POST /api/wellness/activity`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "type": "meditation",
  "duration": 600, // seconds
  "notes": "Morning meditation session"
}
```

---

## 📊 **Analytics APIs**

### Base URL: `http://localhost:5000/api/analytics`

### 1. **Get User Analytics**
- **Endpoint:** `GET /api/analytics/user`
- **Headers:** `Authorization: Bearer <token>`

### 2. **Get Mood Trends**
- **Endpoint:** `GET /api/analytics/mood-trends`
- **Headers:** `Authorization: Bearer <token>`

---

## 🆘 **Support APIs**

### Base URL: `http://localhost:5000/api/support`

### 1. **Create Support Ticket**
- **Endpoint:** `POST /api/support/ticket`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "subject": "Technical Issue",
  "description": "Unable to access journal entries",
  "priority": "medium",
  "category": "technical"
}
```

### 2. **Get Emergency Contacts**
- **Endpoint:** `GET /api/support/emergency`
- **Headers:** `Authorization: Bearer <token>`

---

## 🔒 **Authentication Headers**

For protected routes, include the JWT token in the request header:

```javascript
// Using fetch
fetch('http://localhost:5000/api/auth/me', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

// Using axios
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
```

---

## ⚠️ **Error Responses**

All APIs return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [] // Optional validation errors
}
```

### Common HTTP Status Codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Too Many Requests
- `500`: Internal Server Error

---

## 🔧 **Environment Configuration**

Make sure these environment variables are set in your `.env` file:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database

# JWT
JWT_SECRET=your_super_secure_jwt_secret_key
JWT_EXPIRE=7d

# Server
PORT=5000
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# OpenAI API (for chatbot)
OPENAI_API_KEY=your_openai_api_key

# Email (for notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

---

## 🧪 **Testing the Backend**

Run the test script to verify everything is working:

```bash
cd Backend
node test-backend.js
```

This will test:
- ✅ Environment variables
- ✅ JWT token generation
- ✅ MongoDB connection
- ✅ Database operations

---

## 🚀 **Next Steps**

1. **Start the backend server**: `npm run dev`
2. **Test user registration** using the frontend signup form
3. **Verify token generation** in browser network tab
4. **Check MongoDB** for user data storage
5. **Configure additional services** (OpenAI, Email, Cloudinary) as needed

---

## 📞 **Need Help?**

If you encounter any issues:

1. Check the console logs for error messages
2. Verify environment variables are set correctly
3. Ensure MongoDB connection is working
4. Test API endpoints using Postman or similar tools
5. Check CORS settings if frontend can't connect to backend

Your backend is now **secure and fully functional** with proper token generation and MongoDB integration! 🎉
