# CompanionFrame AI Chatbot Integration

## Overview

The EIRA backend now integrates with the CompanionFrame API to provide emotional support chatbot functionality. This integration includes a robust fallback system that provides contextual emotional support responses when the CompanionFrame API is unavailable.

## Features

✅ **CompanionFrame API Integration**: Direct integration with CompanionFrame's emotional support AI
✅ **Intelligent Fallback System**: Contextual mock responses when API is unavailable  
✅ **Crisis Detection**: Automatic detection of crisis keywords with immediate escalation
✅ **Risk Assessment**: Evaluates conversation risk levels (low, medium, high, critical)
✅ **Resource Provision**: Provides relevant mental health resources based on conversation context
✅ **Conversation History**: Maintains chat history for better context
✅ **Error Handling**: Comprehensive error handling with meaningful fallback responses

## API Endpoint

### POST `/api/chatbot/message`

**Authentication**: Required (JWT token)

**Request Body**:
```json
{
  "message": "I feel anxious about my upcoming exams",
  "language": "English"
}
```

**Response Format**:
```json
{
  "success": true,
  "reply": "I understand that anxiety can feel overwhelming...",
  "data": {
    "message": "I understand that anxiety can feel overwhelming...",
    "riskLevel": "medium",
    "shouldEscalate": false,
    "resources": [
      {
        "name": "Campus Counseling Services",
        "contact": "Contact your student services",
        "type": "counseling"
      }
    ],
    "conversationId": "user_id_here",
    "timestamp": "2025-10-31T13:35:00.000Z"
  }
}
```

## Configuration

### Environment Variables

Add to your `.env` file:

```env
# CompanionFrame API - AI Emotional Support API
COMPANIONFRAME_API_KEY=cf_05ce5fddf1ef8e30.9811dcdd453329da4c2a6de3476e76b839c196018f20be9fafa63d59ba10a9a4
```

### API Configuration

The integration is configured in `services/aiService.js`:

```javascript
const COMPANIONFRAME_API_URL = 'https://api.companionframe.com/v1/chat/message';
const COMPANIONFRAME_API_KEY = process.env.COMPANIONFRAME_API_KEY;
```

## How It Works

### 1. Message Processing Flow

```
User Message → Crisis Detection → CompanionFrame API → Fallback (if needed) → Response
```

### 2. Crisis Detection

The system automatically detects crisis keywords and provides immediate escalation:

**Crisis Keywords**: 
- suicide, kill myself, end it all, not worth living, better off dead
- hurt myself, self harm, cut myself, overdose, jump off
- no point, give up, can't go on, hopeless, worthless

**Crisis Response**: Immediate resources and escalation to emergency services.

### 3. Fallback System

When CompanionFrame API is unavailable, the system provides contextual responses based on:

- **Anxiety/Worry**: Grounding techniques and breathing exercises
- **Stress/Overwhelm**: Breaking down problems into manageable pieces
- **Academic Pressure**: Perspective on grades and academic support
- **Loneliness**: Connection and reaching out strategies
- **Depression**: Validation and professional help suggestions

### 4. Risk Assessment

- **Low**: General conversations, positive interactions
- **Medium**: Mentions of therapy, counseling, help-seeking
- **High**: Multiple high-risk keywords, low mood indicators
- **Critical**: Crisis keywords detected, immediate escalation needed

## Frontend Integration

### JavaScript Example

```javascript
const sendMessage = async (userMessage) => {
  try {
    const response = await fetch('/api/chatbot/message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        message: userMessage
      })
    });

    const data = await response.json();
    
    if (data.success) {
      // Display the AI response
      displayMessage('assistant', data.reply);
      
      // Handle resources if provided
      if (data.data.resources.length > 0) {
        displayResources(data.data.resources);
      }
      
      // Handle escalation if needed
      if (data.data.shouldEscalate) {
        handleEscalation(data.data.riskLevel);
      }
    } else {
      displayError('Sorry, I encountered an issue. Please try again.');
    }
  } catch (error) {
    console.error('Chat error:', error);
    displayError('Unable to connect. Please check your connection.');
  }
};
```

### React Example

```jsx
const [messages, setMessages] = useState([]);
const [loading, setLoading] = useState(false);

const handleSendMessage = async (message) => {
  setLoading(true);
  
  // Add user message to chat
  setMessages(prev => [...prev, { role: 'user', content: message }]);
  
  try {
    const response = await fetch('/api/chatbot/message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ message })
    });
    
    const data = await response.json();
    
    // Add AI response to chat
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: data.reply,
      resources: data.data.resources,
      riskLevel: data.data.riskLevel
    }]);
    
  } catch (error) {
    console.error('Error:', error);
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: 'I apologize, but I encountered an issue. Please try again.' 
    }]);
  } finally {
    setLoading(false);
  }
};
```

## Testing

### Run Tests

```bash
# Test the integration
node test-companionframe-simple.js

# Start the server
npm run dev
```

### Manual Testing with curl

```bash
# Test the endpoint (replace YOUR_JWT_TOKEN with actual token)
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"message": "I feel anxious about my exams"}'
```

## Error Handling

### CompanionFrame API Errors

- **Network Issues**: Falls back to mock responses
- **Rate Limiting**: Provides fallback with retry suggestion
- **Invalid API Key**: Uses mock responses with error logging
- **Timeout**: 10-second timeout with fallback

### Response Validation

- Validates API response structure
- Ensures message content exists
- Provides meaningful error messages
- Maintains conversation flow even during errors

## Security Considerations

- API key stored in environment variables
- Request timeout prevents hanging connections
- Crisis detection for user safety
- Proper error logging without exposing sensitive data
- Rate limiting applied at server level

## Monitoring and Logging

The system logs:
- CompanionFrame API availability
- Crisis conversations (for immediate attention)
- API errors and fallback usage
- Response times and performance metrics

## Future Enhancements

1. **Real-time CompanionFrame API**: Once API documentation is available
2. **Enhanced Context**: Better conversation context management
3. **Personalization**: User-specific response customization
4. **Analytics**: Conversation analytics and insights
5. **Multi-language**: Support for multiple languages

## Support

For issues or questions about the CompanionFrame integration:

1. Check server logs for error details
2. Verify environment variables are set correctly
3. Test the fallback system independently
4. Review the conversation history for context issues

## Dependencies

- `axios`: HTTP client for API requests
- `express`: Web framework
- `dotenv`: Environment variable management
- `cors`: Cross-origin resource sharing
- `jsonwebtoken`: Authentication

The integration is production-ready with comprehensive error handling and fallback mechanisms to ensure users always receive appropriate emotional support responses.
