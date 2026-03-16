# EIRA Backend API Integration Guide

## Overview
This guide explains how the EIRA frontend connects to the backend API for authentication and journal functionality.

## Base Configuration

### API Base URL
```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

### Authentication Headers
```javascript
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};
```

## Authentication Endpoints

### 1. User Registration
**Endpoint:** `POST /api/auth/register`

**Frontend Implementation:** `Frontend/app/components/Signup/page.js`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890"
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Registration successful! Please check your email for verification.",
  "token": "jwt_token_here",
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

### 2. User Login
**Endpoint:** `POST /api/auth/login`

**Frontend Implementation:** `Frontend/app/components/Login/page.js`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "jwt_token_here",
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

## Journal Endpoints

### 1. Get All Journal Entries
**Endpoint:** `GET /api/journal`

**Frontend Implementation:** `Frontend/app/components/Journal/page.js` - `fetchJournalEntries()`

**Headers:** Requires Authorization

**Query Parameters (Optional):**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `sortBy`: Sort field (default: 'createdAt')
- `sortOrder`: 'asc' or 'desc' (default: 'desc')
- `mood`: Mood filter (e.g., '5' or '5-8')
- `tags`: Comma-separated tags
- `dateFrom`: Start date filter
- `dateTo`: End date filter
- `search`: Search in title and content

**Success Response:**
```json
{
  "success": true,
  "count": 5,
  "total": 15,
  "totalPages": 2,
  "currentPage": 1,
  "data": [
    {
      "_id": "entry_id",
      "title": "My Day",
      "content": "Today was a good day...",
      "mood": 8,
      "tags": ["happy", "productive"],
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "user": {
        "_id": "user_id",
        "name": "John Doe",
        "avatar": ""
      }
    }
  ]
}
```

### 2. Create New Journal Entry
**Endpoint:** `POST /api/journal`

**Frontend Implementation:** `Frontend/app/components/Journal/page.js` - `saveJournalEntry()`

**Headers:** Requires Authorization

**Request Body:**
```json
{
  "title": "My Day",
  "content": "Today was a good day. I accomplished a lot and felt really positive.",
  "mood": 8,
  "tags": ["happy", "productive"],
  "isSharedWithCounselor": false
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Journal entry created successfully",
  "data": {
    "_id": "entry_id",
    "title": "My Day",
    "content": "Today was a good day...",
    "mood": 8,
    "tags": ["happy", "productive"],
    "createdAt": "2024-01-15T10:30:00Z",
    "user": {
      "_id": "user_id",
      "name": "John Doe",
      "avatar": ""
    }
  }
}
```

### 3. Update Journal Entry
**Endpoint:** `PUT /api/journal/:id`

**Frontend Implementation:** `Frontend/app/components/Journal/page.js` - `saveJournalEntry()` (when editing)

**Headers:** Requires Authorization

**Request Body:** Same as create entry

**Success Response:** Same as create entry

### 4. Delete Journal Entry
**Endpoint:** `DELETE /api/journal/:id`

**Frontend Implementation:** `Frontend/app/components/Journal/page.js` - `deleteJournalEntry()`

**Headers:** Requires Authorization

**Success Response:**
```json
{
  "success": true,
  "message": "Journal entry deleted successfully"
}
```

### 5. Get Single Journal Entry
**Endpoint:** `GET /api/journal/:id`

**Headers:** Requires Authorization

**Success Response:**
```json
{
  "success": true,
  "data": {
    "_id": "entry_id",
    "title": "My Day",
    "content": "Today was a good day...",
    "mood": 8,
    "tags": ["happy", "productive"],
    "createdAt": "2024-01-15T10:30:00Z",
    "user": {
      "_id": "user_id",
      "name": "John Doe",
      "avatar": ""
    }
  }
}
```

## Error Handling

### Common Error Responses

**Authentication Error (401):**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

**Validation Error (400):**
```json
{
  "success": false,
  "message": "Content and mood are required"
}
```

**Not Found Error (404):**
```json
{
  "success": false,
  "message": "Journal entry not found"
}
```

**Server Error (500):**
```json
{
  "success": false,
  "message": "Internal server error"
}
```

## Frontend Error Handling

The frontend components handle errors by:

1. **Displaying error messages** in the UI
2. **Logging errors** to console for debugging
3. **Providing fallback states** when API calls fail
4. **Showing loading states** during API calls

## Token Management

### Storage
- JWT tokens are stored in `localStorage` with key `'token'`
- User data is stored in `localStorage` with key `'user'`

### Usage
- All protected routes require the `Authorization: Bearer <token>` header
- Tokens expire after 7 days (configurable in backend)
- Frontend checks for token presence before making API calls

## Testing the Integration

### 1. Start the Backend
```bash
cd Backend
npm install
npm run dev
```

### 2. Start the Frontend
```bash
cd Frontend
npm install
npm run dev
```

### 3. Test Flow
1. **Register** a new user at `/components/Signup`
2. **Login** with credentials at `/components/Login`
3. **Navigate** to Journal at `/components/Journal`
4. **Create** a new journal entry
5. **Edit** and **delete** entries
6. **Verify** data persistence by refreshing the page

## Additional Features

### AI Analysis
- Journal entries are automatically analyzed by AI for sentiment and risk assessment
- Analysis results are stored in the `aiAnalysis` field of journal entries

### Real-time Features
- Socket.io integration for real-time notifications
- Counselor alerts for high-risk journal entries

### Security Features
- Rate limiting on sensitive endpoints
- Password hashing with bcrypt
- JWT token expiration
- CORS protection
- Input validation and sanitization

## Environment Variables

### Backend (.env)
```env
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_jwt_secret
JWT_EXPIRE=7d
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Deployment Considerations

1. **Update CORS settings** for production frontend URL
2. **Use HTTPS** in production
3. **Set secure environment variables**
4. **Configure proper MongoDB connection**
5. **Set up proper error logging**
