'use client';
import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import styles from './ChatRoom.module.css';

export default function ChatRoom({ groupId, groupName, onClose }) {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Generate or get session ID for consistent anonymous names
    let sessionId = localStorage.getItem(`session_${groupId}`);
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem(`session_${groupId}`, sessionId);
    }

    const newSocket = io('http://localhost:5000', {
      auth: { token },
      extraHeaders: {
        'x-session-id': sessionId
      }
    });

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
      // Join the specific group
      newSocket.emit('join-group', groupId);
      // Get online users
      newSocket.emit('get-online-users', groupId);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    // Listen for group messages
    newSocket.on('group-messages', (data) => {
      if (data.groupId === groupId) {
        setMessages(data.messages);
      }
    });

    // Fallback: Load messages via REST API if socket doesn't provide them
    const loadMessages = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/groups/${groupId}/messages`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setMessages(data.data || []);
        }
      } catch (error) {
        console.error('Error loading messages:', error);
      }
    };

    // Load messages after a short delay if socket doesn't provide them
    const messageTimeout = setTimeout(() => {
      if (messages.length === 0) {
        loadMessages();
      }
    }, 2000);

    // Listen for new messages
    newSocket.on('new-group-message', (data) => {
      if (data.groupId === groupId) {
        setMessages(prev => [...prev, data.message]);
      }
    });

    // Listen for typing indicators
    newSocket.on('user-typing', (data) => {
      if (data.groupId === groupId) {
        setTypingUsers(prev => {
          if (!prev.find(user => user.userId === data.userId)) {
            return [...prev, { userId: data.userId, userName: data.userName }];
          }
          return prev;
        });
      }
    });

    newSocket.on('user-stopped-typing', (data) => {
      if (data.groupId === groupId) {
        setTypingUsers(prev => prev.filter(user => user.userId !== data.userId));
      }
    });

    // Listen for online users
    newSocket.on('online-users', (data) => {
      if (data.groupId === groupId) {
        setOnlineUsers(data.users);
      }
    });

    // Listen for user join/leave events
    newSocket.on('user-joined-group', (data) => {
      console.log(`${data.userName} joined the group`);
    });

    newSocket.on('user-left-group', (data) => {
      console.log(`${data.userName} left the group`);
    });

    // Listen for message reactions
    newSocket.on('message-reaction-updated', (data) => {
      if (data.groupId === groupId) {
        setMessages(prev => prev.map(msg => 
          msg.id === data.messageId 
            ? { ...msg, reactions: data.reactions }
            : msg
        ));
      }
    });

    // Error handling
    newSocket.on('error', (error) => {
      console.error('Socket error:', error.message);
      // Show user-friendly error message
      if (error.message.includes('Authentication')) {
        alert('Session expired. Please refresh and login again.');
      } else if (error.message.includes('not a member')) {
        alert('You need to join this group to participate in chat.');
      } else {
        alert(`Error: ${error.message}`);
      }
    });

    setSocket(newSocket);

    return () => {
      clearTimeout(messageTimeout);
      newSocket.emit('leave-group', groupId);
      newSocket.disconnect();
    };
  }, [groupId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle typing indicators
  const handleTypingStart = () => {
    if (!isTyping && socket) {
      setIsTyping(true);
      socket.emit('typing-start', { groupId });
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      if (socket) {
        socket.emit('typing-stop', { groupId });
        setIsTyping(false);
      }
    }, 2000);
  };

  // Send message
  const handleSendMessage = (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !socket) return;

    // Stop typing indicator
    if (isTyping) {
      socket.emit('typing-stop', { groupId });
      setIsTyping(false);
    }

    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Send message
    socket.emit('send-group-message', {
      groupId,
      content: newMessage.trim(),
      isAnonymous: true,
      messageType: 'text'
    });

    setNewMessage('');
  };

  // React to message
  const handleReaction = (messageId, emoji) => {
    if (socket) {
      socket.emit('react-to-message', {
        groupId,
        messageId,
        emoji
      });
    }
  };

  // Report message
  const handleReportMessage = (messageId, reason) => {
    if (socket) {
      socket.emit('report-message', {
        groupId,
        messageId,
        reason
      });
    }
  };

  // Format timestamp
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={styles.chatRoom}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.groupInfo}>
          <h3>{groupName}</h3>
          <span className={styles.status}>
            {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </span>
          <span className={styles.onlineCount}>
            {onlineUsers.length} online
          </span>
        </div>
        <button className={styles.closeBtn} onClick={onClose}>
          ✕
        </button>
      </div>

      {/* Messages Area */}
      <div className={styles.messagesArea}>
        {messages.map((message) => (
          <div key={message.id} className={styles.message}>
            <div className={styles.messageHeader}>
              <span className={styles.senderName}>
                {message.isAnonymous ? (message.senderAnonId || 'Anonymous User') : (message.user?.name || 'Unknown User')}
              </span>
              <span className={styles.timestamp}>
                {formatTime(message.timestamp || message.createdAt)}
              </span>
            </div>
            <div className={styles.messageContent}>
              {message.text || message.content}
              {message.isEdited && <span className={styles.edited}>(edited)</span>}
            </div>
            
            {/* Message Actions */}
            <div className={styles.messageActions}>
              <button onClick={() => handleReaction(message.id, '👍')}>👍</button>
              <button onClick={() => handleReaction(message.id, '❤️')}>❤️</button>
              <button onClick={() => handleReaction(message.id, '😊')}>😊</button>
              <button 
                onClick={() => handleReportMessage(message.id, 'inappropriate')}
                className={styles.reportBtn}
              >
                ⚠️
              </button>
            </div>

            {/* Reactions */}
            {message.reactions && message.reactions.length > 0 && (
              <div className={styles.reactions}>
                {message.reactions.map((reaction, index) => (
                  <span key={index} className={styles.reaction}>
                    {reaction.emoji}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className={styles.typingIndicator}>
            {typingUsers.map(user => user.userName).join(', ')} 
            {typingUsers.length === 1 ? ' is' : ' are'} typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className={styles.messageForm}>
        <input
          type="text"
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            handleTypingStart();
          }}
          placeholder="Type your message... (anonymous)"
          className={styles.messageInput}
          maxLength={1000}
          disabled={!isConnected}
        />
        <button 
          type="submit" 
          className={styles.sendBtn}
          disabled={!newMessage.trim() || !isConnected}
        >
          Send
        </button>
      </form>

      {/* Connection Status */}
      {!isConnected && (
        <div className={styles.connectionStatus}>
          Reconnecting...
        </div>
      )}
    </div>
  );
}
