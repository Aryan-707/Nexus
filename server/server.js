const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
const server = http.createServer(app);

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((url) => url.trim())
  : ['http://localhost:3000'];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' }));

// -------------------------------------------------------------------
// Socket.io — Realtime messaging, presence, stories
// -------------------------------------------------------------------
const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'], credentials: true },
  pingTimeout: 60000,
});

// Track online users: Map<userId, socketId>
const onlineUsers = new Map();

io.on('connection', (socket) => {
  // Presence: user comes online
  socket.on('presence_update', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('presence_update', Array.from(onlineUsers.keys()));
  });

  // Messaging: join a chat room
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
  });

  // Messaging: relay message to room
  socket.on('send_message', (data) => {
    socket.to(data.roomId).emit('receive_message', data);
  });

  // Typing indicators
  socket.on('typing', (data) => {
    socket.to(data.roomId).emit('typing', data);
  });

  socket.on('stop_typing', (data) => {
    socket.to(data.roomId).emit('stop_typing', data);
  });

  // Stories: broadcast new story to all connected clients
  socket.on('story_created', (story) => {
    io.emit('story_created', story);
  });

  socket.on('story_deleted', (storyId) => {
    io.emit('story_deleted', storyId);
  });

  // Disconnect: remove from presence map
  socket.on('disconnect', () => {
    for (const [userId, socketId] of onlineUsers) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit('presence_update', Array.from(onlineUsers.keys()));
  });
});

app.set('io', io);

// -------------------------------------------------------------------
// API Routes
// -------------------------------------------------------------------
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/messages', require('./routes/message.routes'));
app.use('/api/stories', require('./routes/story.routes'));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ success: false, message: err.message });
});

// -------------------------------------------------------------------
// Start Server
// -------------------------------------------------------------------
const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  });
}

module.exports = { app, server, io };
