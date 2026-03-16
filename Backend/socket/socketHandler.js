const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Group = require('../models/Group');
const Message = require('../models/Message');
const AnonMap = require('../models/AnonMap');

// Store active connections
const activeUsers = new Map();
const groupRooms = new Map();

const socketHandler = (io) => {
  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: Invalid user'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.name} connected: ${socket.id}`);
    
    // Store active user
    activeUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      joinedAt: new Date()
    });

    // Join user to their groups
    socket.on('join-groups', async () => {
      try {
        const userGroups = await Group.getUserGroups(socket.userId);
        
        userGroups.forEach(group => {
          const roomName = `group_${group._id}`;
          socket.join(roomName);
          
          // Track group room members
          if (!groupRooms.has(roomName)) {
            groupRooms.set(roomName, new Set());
          }
          groupRooms.get(roomName).add(socket.userId);
          
          console.log(`User ${socket.user.name} joined group room: ${roomName}`);
        });

        // Emit user's groups
        socket.emit('groups-joined', userGroups.map(group => ({
          id: group._id,
          name: group.name,
          memberCount: group.memberCount
        })));
      } catch (error) {
        console.error('Error joining groups:', error);
        socket.emit('error', { message: 'Failed to join groups' });
      }
    });

    // Join specific group room
    socket.on('join-group', async (groupId) => {
      try {
        const group = await Group.findById(groupId);
        
        if (!group) {
          return socket.emit('error', { message: 'Group not found' });
        }

        // Check if user is a member
        const isMember = group.members.some(member => 
          member.user.toString() === socket.userId && member.isActive
        );

        if (!isMember && group.settings.isPrivate) {
          return socket.emit('error', { message: 'Access denied to private group' });
        }

        const roomName = `group_${groupId}`;
        socket.join(roomName);

        // Track group room members
        if (!groupRooms.has(roomName)) {
          groupRooms.set(roomName, new Set());
        }
        groupRooms.get(roomName).add(socket.userId);

        // Notify others in the group
        socket.to(roomName).emit('user-joined-group', {
          userId: socket.userId,
          userName: socket.user.name,
          timestamp: new Date()
        });

        // Send recent messages to the user
        const recentMessages = await Message.getRecentMessages(groupId, 50);
        const formattedMessages = recentMessages.reverse().map(msg => ({
          id: msg._id,
          text: msg.text,
          senderAnonId: msg.senderAnonId,
          user: msg.isAnonymous ? null : {
            id: msg.sender._id,
            name: msg.sender.name,
            avatar: msg.sender.avatar
          },
          isAnonymous: msg.isAnonymous,
          timestamp: msg.createdAt,
          messageType: msg.messageType,
          reactions: msg.reactions
        }));

        socket.emit('group-messages', {
          groupId,
          messages: formattedMessages
        });

        console.log(`User ${socket.user.name} joined group: ${groupId}`);
      } catch (error) {
        console.error('Error joining group:', error);
        socket.emit('error', { message: 'Failed to join group' });
      }
    });

    // Leave group room
    socket.on('leave-group', (groupId) => {
      const roomName = `group_${groupId}`;
      socket.leave(roomName);

      // Remove from group room tracking
      if (groupRooms.has(roomName)) {
        groupRooms.get(roomName).delete(socket.userId);
        if (groupRooms.get(roomName).size === 0) {
          groupRooms.delete(roomName);
        }
      }

      // Notify others in the group
      socket.to(roomName).emit('user-left-group', {
        userId: socket.userId,
        userName: socket.user.name,
        timestamp: new Date()
      });

      console.log(`User ${socket.user.name} left group: ${groupId}`);
    });

    // Send message to group
    socket.on('send-group-message', async (data) => {
      try {
        const { groupId, content, isAnonymous = true, messageType = 'text' } = data;

        if (!content || content.trim().length === 0) {
          return socket.emit('error', { message: 'Message content is required' });
        }

        if (content.length > 1000) {
          return socket.emit('error', { message: 'Message too long (max 1000 characters)' });
        }

        const group = await Group.findById(groupId);
        
        if (!group) {
          return socket.emit('error', { message: 'Group not found' });
        }

        // Check if user is a member
        const isMember = group.members.some(member => 
          member.user.toString() === socket.userId && member.isActive
        );

        if (!isMember) {
          return socket.emit('error', { message: 'You are not a member of this group' });
        }

        // Generate session ID for anonymous mapping
        const sessionId = socket.handshake.headers['x-session-id'] || `session_${Date.now()}_${Math.random()}`;

        // Get anonymous name for this user in this group
        let senderAnonId = null;
        if (isAnonymous) {
          senderAnonId = await AnonMap.getAnonName(socket.userId, groupId, sessionId);
        }

        // Create message using new Message model
        const message = await Message.create({
          groupId,
          sender: socket.userId,
          senderAnonId: senderAnonId || `User${Math.floor(Math.random() * 1000)}`,
          text: content.trim(),
          messageType,
          isAnonymous
        });

        // Update group statistics
        group.statistics.totalMessages = (group.statistics.totalMessages || 0) + 1;
        group.statistics.lastActivity = new Date();
        await group.save();

        // Populate sender info
        await message.populate('sender', 'name avatar');

        // Prepare message for broadcast
        const messageForBroadcast = {
          id: message._id,
          text: message.text,
          senderAnonId: message.senderAnonId,
          user: message.isAnonymous ? null : {
            id: socket.userId,
            name: socket.user.name,
            avatar: socket.user.avatar
          },
          isAnonymous: message.isAnonymous,
          messageType: message.messageType,
          timestamp: message.createdAt,
          reactions: []
        };

        // Broadcast to all users in the group room
        const roomName = `group_${groupId}`;
        io.to(roomName).emit('new-group-message', {
          groupId,
          message: messageForBroadcast
        });

        console.log(`Message sent to group ${groupId} by ${socket.user.name}`);
      } catch (error) {
        console.error('Error sending group message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // React to message
    socket.on('react-to-message', async (data) => {
      try {
        const { groupId, messageId, emoji } = data;

        const message = await Message.findById(messageId);
        if (!message) {
          return socket.emit('error', { message: 'Message not found' });
        }

        // Check if user is member of the group
        const group = await Group.findById(groupId);
        const isMember = group.members.some(member => 
          member.user.toString() === socket.userId && member.isActive
        );

        if (!isMember) {
          return socket.emit('error', { message: 'You are not a member of this group' });
        }

        await message.addReaction(socket.userId, emoji);

        // Broadcast reaction update
        const roomName = `group_${groupId}`;
        io.to(roomName).emit('message-reaction-updated', {
          groupId,
          messageId,
          reactions: message.reactions
        });
      } catch (error) {
        console.error('Error reacting to message:', error);
        socket.emit('error', { message: 'Failed to react to message' });
      }
    });

    // Report message
    socket.on('report-message', async (data) => {
      try {
        const { groupId, messageId, reason } = data;

        const message = await Message.findById(messageId);
        if (!message) {
          return socket.emit('error', { message: 'Message not found' });
        }

        await message.reportMessage(socket.userId, reason);

        // Notify moderators (implement notification system)
        console.log(`Message ${messageId} reported by ${socket.user.name} for: ${reason}`);

        socket.emit('message-reported', {
          message: 'Message reported successfully. Moderators will review it.'
        });
      } catch (error) {
        console.error('Error reporting message:', error);
        socket.emit('error', { message: 'Failed to report message' });
      }
    });

    // Typing indicator
    socket.on('typing-start', (data) => {
      const { groupId } = data;
      const roomName = `group_${groupId}`;
      
      socket.to(roomName).emit('user-typing', {
        userId: socket.userId,
        userName: socket.user.name,
        groupId
      });
    });

    socket.on('typing-stop', (data) => {
      const { groupId } = data;
      const roomName = `group_${groupId}`;
      
      socket.to(roomName).emit('user-stopped-typing', {
        userId: socket.userId,
        groupId
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User ${socket.user.name} disconnected: ${socket.id}`);
      
      // Remove from active users
      activeUsers.delete(socket.userId);

      // Remove from all group rooms
      groupRooms.forEach((members, roomName) => {
        if (members.has(socket.userId)) {
          members.delete(socket.userId);
          
          // Notify others in the group
          socket.to(roomName).emit('user-disconnected', {
            userId: socket.userId,
            userName: socket.user.name,
            timestamp: new Date()
          });

          // Clean up empty rooms
          if (members.size === 0) {
            groupRooms.delete(roomName);
          }
        }
      });
    });

    // Get online users in group
    socket.on('get-online-users', (groupId) => {
      const roomName = `group_${groupId}`;
      const onlineUsers = [];
      
      if (groupRooms.has(roomName)) {
        groupRooms.get(roomName).forEach(userId => {
          const activeUser = activeUsers.get(userId);
          if (activeUser) {
            onlineUsers.push({
              id: userId,
              name: activeUser.user.name,
              avatar: activeUser.user.avatar
            });
          }
        });
      }

      socket.emit('online-users', {
        groupId,
        users: onlineUsers
      });
    });
  });

  // Utility function to get active users count
  io.getActiveUsersCount = () => activeUsers.size;
  
  // Utility function to get group room info
  io.getGroupRoomInfo = (groupId) => {
    const roomName = `group_${groupId}`;
    return {
      roomName,
      memberCount: groupRooms.has(roomName) ? groupRooms.get(roomName).size : 0,
      members: groupRooms.has(roomName) ? Array.from(groupRooms.get(roomName)) : []
    };
  };
};

module.exports = socketHandler;
