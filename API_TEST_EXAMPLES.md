# 🧪 EIRA API Testing Examples

## 🔐 Authentication Tests

### 1. Register New User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com", 
    "password": "password123",
    "phone": "1234567890"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### 2. Login User
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### 3. Get Current User (Protected)
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 👥 Group Management Tests

### 1. Get All Groups
```bash
curl -X GET http://localhost:5000/api/groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "count": 2,
  "total": 2,
  "totalPages": 1,
  "currentPage": 1,
  "data": [
    {
      "_id": "...",
      "name": "Anxiety Support Circle",
      "description": "A safe space for anxiety support",
      "category": "anxiety",
      "creator": {
        "_id": "...",
        "name": "Creator Name"
      },
      "memberCount": 5,
      "statistics": {
        "totalMessages": 23,
        "activeMembers": 5,
        "lastActivity": "2024-01-15T10:30:00.000Z"
      }
    }
  ]
}
```

### 2. Create New Group
```bash
curl -X POST http://localhost:5000/api/groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Study Stress Support",
    "description": "Help each other manage academic stress and study pressure",
    "category": "academic"
  }'
```

### 3. Get Groups by Category
```bash
curl -X GET "http://localhost:5000/api/groups?category=anxiety" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Join a Group
```bash
curl -X POST http://localhost:5000/api/groups/GROUP_ID/join \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "I would like to join this support group"
  }'
```

### 5. Get User's Groups
```bash
curl -X GET http://localhost:5000/api/groups/my-groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 6. Get Group Categories
```bash
curl -X GET http://localhost:5000/api/groups/categories
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    {
      "value": "anxiety",
      "label": "Anxiety Support",
      "description": "Support for anxiety-related concerns"
    },
    {
      "value": "depression", 
      "label": "Depression Support",
      "description": "Support for depression and mood disorders"
    },
    {
      "value": "academic",
      "label": "Academic Support", 
      "description": "Academic stress and study-related support"
    }
  ]
}
```

## 🔍 Advanced Query Examples

### 1. Search Groups
```bash
curl -X GET "http://localhost:5000/api/groups?search=anxiety&limit=5" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 2. Paginated Results
```bash
curl -X GET "http://localhost:5000/api/groups?page=2&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Sort by Activity
```bash
curl -X GET "http://localhost:5000/api/groups?sortBy=statistics.lastActivity&sortOrder=desc" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🧪 Frontend Testing with JavaScript

### 1. Test Authentication Flow
```javascript
// Register user
const registerUser = async () => {
  const response = await fetch('http://localhost:5000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      phone: '1234567890'
    })
  });
  
  const data = await response.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data;
};

// Login user
const loginUser = async () => {
  const response = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'test@example.com',
      password: 'password123'
    })
  });
  
  const data = await response.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data;
};
```

### 2. Test Group Operations
```javascript
// Get groups with authentication
const getGroups = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:5000/api/groups', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return await response.json();
};

// Create new group
const createGroup = async (groupData) => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:5000/api/groups', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(groupData)
  });
  return await response.json();
};

// Join group
const joinGroup = async (groupId) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`http://localhost:5000/api/groups/${groupId}/join`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return await response.json();
};
```

## 🚨 Error Testing

### 1. Test Invalid Authentication
```bash
curl -X GET http://localhost:5000/api/groups \
  -H "Authorization: Bearer invalid_token"
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Invalid token"
}
```

### 2. Test Missing Required Fields
```bash
curl -X POST http://localhost:5000/api/groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Missing name field"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Group name and category are required"
}
```

### 3. Test Rate Limiting
```bash
# Send 101 requests quickly to trigger rate limit
for i in {1..101}; do
  curl -X GET http://localhost:5000/api/groups/categories &
done
```

## 🔧 Health Check
```bash
curl -X GET http://localhost:5000/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "EIRA Backend is running successfully!",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "environment": "development"
}
```

## 📊 Performance Testing

### Load Test with curl
```bash
# Test concurrent requests
for i in {1..10}; do
  curl -X GET http://localhost:5000/api/groups/categories &
done
wait
```

### Monitor Response Times
```bash
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:5000/health
```

Create `curl-format.txt`:
```
     time_namelookup:  %{time_namelookup}\n
        time_connect:  %{time_connect}\n
     time_appconnect:  %{time_appconnect}\n
    time_pretransfer:  %{time_pretransfer}\n
       time_redirect:  %{time_redirect}\n
  time_starttransfer:  %{time_starttransfer}\n
                     ----------\n
          time_total:  %{time_total}\n
```

## 🎯 Integration Test Scenarios

### Complete User Journey
1. **Register** → Get JWT token
2. **Login** → Verify token works  
3. **View Groups** → See available groups
4. **Create Group** → Add new group
5. **Join Group** → Join existing group
6. **View My Groups** → See joined groups

### Error Handling Test
1. **Invalid credentials** → Proper error message
2. **Expired token** → Token refresh needed
3. **Duplicate group name** → Validation error
4. **Join non-existent group** → 404 error
5. **Unauthorized access** → 403 error

---

## 🚀 Quick Test Commands

```bash
# Test everything is working
curl http://localhost:5000/health
curl http://localhost:5000/api/groups/categories

# Test with authentication (replace TOKEN)
export TOKEN="your_jwt_token_here"
curl -H "Authorization: Bearer $TOKEN" http://localhost:5000/api/groups
```

**All tests should return proper JSON responses with success/error status!** ✅
