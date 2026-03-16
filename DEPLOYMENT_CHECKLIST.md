# 🚀 EIRA Peer Groups - Deployment Checklist

## 📋 Pre-Deployment Checklist

### ✅ Backend Setup
- [ ] **Dependencies Installed**: Run `npm install` in Backend folder
- [ ] **Environment Variables**: Configure `.env` file with production values
- [ ] **MongoDB Connection**: Test database connection
- [ ] **JWT Secret**: Generate strong, unique JWT secret
- [ ] **CORS Configuration**: Update FRONTEND_URL for production domain
- [ ] **Rate Limiting**: Configure appropriate limits for production
- [ ] **Error Handling**: Verify all error responses are secure
- [ ] **System Test**: Run `node test-system.js` successfully

### ✅ Frontend Setup
- [ ] **Dependencies Installed**: Run `npm install` in Frontend folder
- [ ] **API Endpoints**: Update backend URL for production
- [ ] **Socket.io Connection**: Configure production Socket.io URL
- [ ] **Build Process**: Test `npm run build` successfully
- [ ] **Environment Variables**: Set production environment variables
- [ ] **Error Boundaries**: Implement proper error handling

### ✅ Database Setup
- [ ] **MongoDB Atlas**: Production cluster configured
- [ ] **Database Indexes**: All required indexes created
- [ ] **Connection String**: Production connection string secured
- [ ] **Backup Strategy**: Automated backups configured
- [ ] **User Permissions**: Database user with minimal required permissions

### ✅ Security Checklist
- [ ] **JWT Secret**: Strong, unique secret (min 32 characters)
- [ ] **Password Hashing**: bcrypt with appropriate salt rounds (12+)
- [ ] **Rate Limiting**: Configured to prevent abuse
- [ ] **CORS Policy**: Restrictive CORS configuration
- [ ] **Input Validation**: All inputs validated and sanitized
- [ ] **Error Messages**: No sensitive information in error responses
- [ ] **HTTPS**: SSL/TLS certificates configured
- [ ] **Environment Variables**: No secrets in code/version control

## 🔧 Production Configuration

### Backend Environment Variables
```env
# Production Environment
NODE_ENV=production
PORT=5000

# Database (Use production MongoDB cluster)
MONGODB_URI=mongodb+srv://prod_user:secure_password@prod-cluster.mongodb.net/eira_prod?retryWrites=true&w=majority

# JWT Configuration (Generate strong secret!)
JWT_SECRET=your_super_secure_production_jwt_secret_key_minimum_32_characters_long
JWT_EXPIRE=7d

# Frontend URL (Your production domain)
FRONTEND_URL=https://your-production-domain.com

# Rate Limiting (Adjust for production traffic)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000

# Optional Services
OPENAI_API_KEY=your_openai_api_key_if_using_ai_features
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_production_email@domain.com
EMAIL_PASS=your_app_password

# Emergency Contacts
EMERGENCY_EMAIL=support@yourdomain.com
EMERGENCY_PHONE=+1234567890
```

### Frontend Configuration
```javascript
// Update API base URL in your frontend code
const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-backend-domain.com'
  : 'http://localhost:5000';

// Update Socket.io connection
const socket = io(process.env.NODE_ENV === 'production' 
  ? 'https://your-backend-domain.com'
  : 'http://localhost:5000', {
  auth: { token: localStorage.getItem('token') }
});
```

## 🌐 Deployment Options

### Option 1: Traditional VPS/Server

#### Backend Deployment
```bash
# Install Node.js and PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
npm install -g pm2

# Deploy backend
cd Backend
npm install --production
pm2 start server.js --name "eira-backend"
pm2 startup
pm2 save
```

#### Frontend Deployment
```bash
# Build and deploy frontend
cd Frontend
npm run build
# Serve with nginx or deploy to static hosting
```

### Option 2: Cloud Deployment

#### Backend (Heroku/Railway/Render)
1. Connect your Git repository
2. Set environment variables in dashboard
3. Deploy from main branch
4. Configure custom domain

#### Frontend (Vercel/Netlify)
1. Connect your Git repository
2. Set build command: `npm run build`
3. Set publish directory: `.next` (for Next.js)
4. Configure environment variables
5. Deploy from main branch

### Option 3: Docker Deployment

#### Backend Dockerfile
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

#### Frontend Dockerfile
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

#### Docker Compose
```yaml
version: '3.8'
services:
  backend:
    build: ./Backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - JWT_SECRET=${JWT_SECRET}
  
  frontend:
    build: ./Frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend
```

## 🧪 Testing in Production

### Health Checks
```bash
# Backend health check
curl https://your-backend-domain.com/health

# Test user registration
curl -X POST https://your-backend-domain.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Test group creation (with JWT token)
curl -X POST https://your-backend-domain.com/api/groups \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Group","description":"Test","category":"general"}'
```

### Socket.io Testing
```javascript
// Test Socket.io connection in browser console
const socket = io('https://your-backend-domain.com', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

socket.on('connect', () => {
  console.log('Connected to production server');
  socket.emit('join-groups');
});
```

## 📊 Monitoring & Maintenance

### Performance Monitoring
- [ ] **Response Times**: Monitor API response times
- [ ] **Database Performance**: Monitor MongoDB performance
- [ ] **Socket.io Connections**: Monitor real-time connections
- [ ] **Memory Usage**: Monitor server memory usage
- [ ] **Error Rates**: Track error rates and types

### Log Management
```bash
# PM2 logs
pm2 logs eira-backend

# Custom logging setup
npm install winston
# Configure structured logging in production
```

### Backup Strategy
- [ ] **Database Backups**: Automated daily backups
- [ ] **Code Backups**: Git repository with proper branching
- [ ] **Environment Backups**: Secure backup of environment variables
- [ ] **Recovery Testing**: Regular backup recovery testing

## 🚨 Troubleshooting Guide

### Common Production Issues

#### 1. Database Connection Errors
```bash
# Check MongoDB connection
mongo "mongodb+srv://cluster.mongodb.net/test" --username your_user

# Verify IP whitelist in MongoDB Atlas
# Check firewall settings
```

#### 2. Socket.io Connection Issues
```javascript
// Enable Socket.io debugging
localStorage.debug = 'socket.io-client:socket';

// Check CORS settings
// Verify SSL certificates
```

#### 3. JWT Authentication Failures
```bash
# Verify JWT secret is set
echo $JWT_SECRET

# Check token expiration
# Verify token format
```

#### 4. High Memory Usage
```bash
# Monitor memory usage
pm2 monit

# Restart if needed
pm2 restart eira-backend
```

## 📈 Scaling Considerations

### Horizontal Scaling
- [ ] **Load Balancer**: Configure load balancer for multiple backend instances
- [ ] **Session Management**: Use Redis for session storage
- [ ] **Database Sharding**: Consider MongoDB sharding for large datasets
- [ ] **CDN**: Use CDN for static assets

### Performance Optimization
- [ ] **Database Indexes**: Optimize database queries with proper indexes
- [ ] **Caching**: Implement Redis caching for frequently accessed data
- [ ] **Compression**: Enable gzip compression
- [ ] **Image Optimization**: Optimize images and assets

## ✅ Final Deployment Steps

1. **Pre-deployment Testing**
   ```bash
   cd Backend && node test-system.js
   cd Frontend && npm run build
   ```

2. **Deploy Backend**
   - Configure production environment
   - Deploy to chosen platform
   - Verify health endpoint

3. **Deploy Frontend**
   - Update API endpoints
   - Build production version
   - Deploy to chosen platform

4. **Post-deployment Testing**
   - Test user registration/login
   - Test group creation/joining
   - Test real-time chat functionality
   - Test anonymous messaging

5. **Monitor and Maintain**
   - Set up monitoring dashboards
   - Configure alerts
   - Schedule regular backups
   - Plan maintenance windows

## 🎉 Deployment Complete!

Once all checklist items are completed, your EIRA Peer Groups system will be:

- ✅ **Securely deployed** with proper authentication
- ✅ **Scalable** to handle growing user base
- ✅ **Monitored** for performance and errors
- ✅ **Backed up** with recovery procedures
- ✅ **Production-ready** for real users

Your anonymous peer support chat system is now live and ready to help students connect and support each other! 🌟
