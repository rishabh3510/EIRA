# 📅 Session Booking System - Complete Implementation Guide

## 🎯 Overview

This guide documents the complete implementation of the **Session Booking** feature for the EIRA mental health platform. The system allows users to book therapy sessions through a seamless frontend-to-backend integration.

## 🏗️ Architecture

### Backend Components
- **Model**: `Session.js` - MongoDB schema for session bookings
- **Controller**: `sessionController.js` - Business logic for session management
- **Routes**: `sessionRoutes.js` - API endpoints for session operations
- **Integration**: Added to `server.js` as `/api/session`

### Frontend Components
- **Component**: `doctorProfile/page.js` - Updated booking form with API integration
- **Styling**: `doctor.module.css` - Enhanced with message styles

## 📊 Database Schema

### Session Model Fields
```javascript
{
  userId: ObjectId,           // Reference to User (optional for guest bookings)
  name: String,              // Full name (required)
  email: String,             // Email address (required, validated)
  phone: String,             // Phone number (optional)
  sessionType: String,       // Therapy, Consultation, Follow-up, Counseling, Peer Group
  date: String,              // Date in YYYY-MM-DD format (required)
  time: String,              // Time in HH:MM format (required)
  mode: String,              // online, offline, video-call, in-person
  message: String,           // Optional user message
  status: String,            // pending, confirmed, completed, cancelled, rescheduled
  selectedDoctor: String,    // Selected doctor name
  bookingReference: String,  // Auto-generated unique reference
  adminNotes: String,        // Admin notes (optional)
  confirmedAt: Date,         // Confirmation timestamp
  completedAt: Date,         // Completion timestamp
  cancelledAt: Date,         // Cancellation timestamp
  cancellationReason: String // Reason for cancellation
}
```

## 🔗 API Endpoints

### Public Endpoints (No Authentication Required)

#### 1. Book Session
```http
POST /api/session/book
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "phone": "+1234567890",
  "sessionType": "Therapy",
  "date": "2025-11-15",
  "time": "14:30",
  "mode": "online",
  "message": "I would like to discuss anxiety management.",
  "selectedDoctor": "Dr. Manisha Jain"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Session booked successfully",
  "session": {
    "id": "656a1234567890abcdef1234",
    "bookingReference": "SB-ABC123-DEF456",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "sessionType": "Therapy",
    "date": "2025-11-15",
    "time": "14:30",
    "mode": "online",
    "status": "pending",
    "createdAt": "2025-10-31T12:00:00.000Z"
  }
}
```

#### 2. Get Sessions by Email
```http
GET /api/session/email/john.doe@example.com?status=pending
```

### Protected Endpoints (Authentication Required)

#### 3. Get My Sessions
```http
GET /api/session/my-sessions?status=pending
Authorization: Bearer <jwt_token>
```

#### 4. Get Single Session
```http
GET /api/session/:id
Authorization: Bearer <jwt_token>
```

#### 5. Reschedule Session
```http
PATCH /api/session/reschedule/:id
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "newDate": "2025-11-16",
  "newTime": "15:00",
  "reason": "Schedule conflict"
}
```

#### 6. Cancel Session
```http
DELETE /api/session/:id
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "reason": "Personal reasons"
}
```

### Admin Endpoints (Admin Role Required)

#### 7. Get All Sessions
```http
GET /api/session/all?page=1&limit=10&status=pending&sessionType=Therapy
Authorization: Bearer <admin_jwt_token>
```

#### 8. Update Session Status
```http
PATCH /api/session/update/:id
Authorization: Bearer <admin_jwt_token>
Content-Type: application/json

{
  "status": "confirmed",
  "adminNotes": "Confirmed by admin"
}
```

#### 9. Get Upcoming Sessions
```http
GET /api/session/upcoming?limit=5
Authorization: Bearer <admin_jwt_token>
```

#### 10. Get Session Statistics
```http
GET /api/session/stats
Authorization: Bearer <admin_jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 150,
    "pending": 25,
    "confirmed": 30,
    "completed": 80,
    "cancelled": 15,
    "active": 55
  }
}
```

## 🎨 Frontend Integration

### Form State Management
```javascript
const [formData, setFormData] = useState({
  name: '',
  email: '',
  phone: '',
  date: '',
  time: '',
  sessionType: '',
  message: '',
  mode: 'online'
});
```

### API Call Example
```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  setIsLoading(true);

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/session/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...formData,
        selectedDoctor: selectedDoctor || ''
      }),
    });

    const data = await response.json();

    if (response.ok) {
      setMessage({
        type: 'success',
        text: `Session booked successfully! Booking Reference: ${data.session.bookingReference}`
      });
      // Reset form...
    }
  } catch (error) {
    setMessage({
      type: 'error',
      text: 'Network error. Please try again.'
    });
  } finally {
    setIsLoading(false);
  }
};
```

## ⚙️ Environment Configuration

### Backend (.env)
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eira_db
PORT=5000
JWT_SECRET=your_jwt_secret_key
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## 🚀 Running the Application

### 1. Start Backend
```bash
cd Backend
npm install
npm start
```

### 2. Start Frontend
```bash
cd Frontend
npm install
npm run dev
```

### 3. Test the Integration
```bash
cd Backend
node test-session-booking.js
```

## 🧪 Testing

### Manual Testing Steps

1. **Navigate to Booking Page**
   - Go to `http://localhost:3000/components/doctorProfile`

2. **Fill Out Form**
   - Enter name, email, phone
   - Select future date and time
   - Choose session type
   - Add optional message
   - Select a doctor (optional)

3. **Submit Form**
   - Click "Book Demo Session"
   - Verify success message with booking reference
   - Check form resets after successful submission

4. **Test Validation**
   - Try submitting with missing required fields
   - Try invalid email format
   - Try past date/time
   - Verify error messages display correctly

### Automated Testing
```bash
# Run the test script
node test-session-booking.js
```

## 🔧 Validation Rules

### Required Fields
- Name (max 100 characters)
- Email (valid format)
- Session Type (from enum list)
- Date (YYYY-MM-DD format, future date)
- Time (HH:MM format, future time)

### Optional Fields
- Phone (max 20 characters)
- Message (max 1000 characters)
- Selected Doctor (max 100 characters)

### Business Rules
- Sessions must be scheduled for future date/time
- Duplicate time slots are prevented
- Email format validation
- Automatic booking reference generation

## 📱 User Experience Features

### Success States
- ✅ Clear success message with booking reference
- ✅ Form reset after successful submission
- ✅ Loading state during submission

### Error Handling
- ❌ Validation error messages
- ❌ Network error handling
- ❌ Server error display
- ❌ Duplicate booking prevention

### Accessibility
- 🎯 Required field indicators (*)
- 🎯 Form validation feedback
- 🎯 Loading states for better UX
- 🎯 Clear error messaging

## 🔐 Security Features

### Data Validation
- Server-side input validation
- Email format verification
- Date/time format validation
- SQL injection prevention (MongoDB)

### Authentication
- Optional user authentication
- Guest booking support
- JWT token validation for protected routes
- Role-based access control (admin features)

## 📈 Monitoring & Analytics

### Available Metrics
- Total bookings
- Bookings by status
- Popular session types
- Peak booking times
- Conversion rates

### Admin Dashboard Data
```javascript
// Get session statistics
GET /api/session/stats

// Get upcoming sessions
GET /api/session/upcoming

// Filter by date range
GET /api/session/all?startDate=2025-11-01&endDate=2025-11-30
```

## 🛠️ Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure `FRONTEND_URL` is set correctly in backend .env
   - Check CORS configuration in server.js

2. **Database Connection**
   - Verify MongoDB URI in .env
   - Check network connectivity
   - Ensure database user has proper permissions

3. **API Endpoint Not Found**
   - Verify session routes are imported in server.js
   - Check route definitions in sessionRoutes.js

4. **Form Submission Fails**
   - Check network tab in browser dev tools
   - Verify API URL in frontend environment
   - Check server logs for errors

### Debug Commands
```bash
# Test database connection
node test-database-connection.js

# Test session booking API
node test-session-booking.js

# Check server status
curl http://localhost:5000/health
```

## 🔄 Future Enhancements

### Planned Features
- [ ] Email notifications for bookings
- [ ] SMS reminders
- [ ] Calendar integration
- [ ] Payment processing
- [ ] Video call integration
- [ ] Automated scheduling
- [ ] Waitlist management
- [ ] Multi-language support

### Technical Improvements
- [ ] Rate limiting for booking endpoints
- [ ] Caching for frequently accessed data
- [ ] Real-time updates with WebSockets
- [ ] Advanced analytics dashboard
- [ ] Automated testing suite
- [ ] Performance monitoring

## 📞 Support

For technical support or questions about the session booking system:

1. Check the troubleshooting section above
2. Review server logs for error details
3. Test API endpoints using the provided test script
4. Verify environment configuration

---

**Last Updated**: October 31, 2025  
**Version**: 1.0.0  
**Compatibility**: Node.js 16+, Next.js 13+, MongoDB 5+
