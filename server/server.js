const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const setupSwagger = require('./swagger');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const server = http.createServer(app);

// -------------------------------------------------------------------
// CORS Configuration — uses environment variable for allowed origins
// -------------------------------------------------------------------
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((url) => url.trim())
  : ['http://localhost:3000'];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// -------------------------------------------------------------------
// Socket.io Setup — Real-time messaging
// -------------------------------------------------------------------
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
});

// Track online users: Map<userId, socketId>
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // User comes online
  socket.on('user_online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('online_users', Array.from(onlineUsers.keys()));
  });

  // Join a chat room
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room: ${roomId}`);
  });

  // Send message
  socket.on('send_message', (data) => {
    socket.to(data.roomId).emit('receive_message', data);
  });

  // Typing indicator
  socket.on('typing', (data) => {
    socket.to(data.roomId).emit('user_typing', data);
  });

  socket.on('stop_typing', (data) => {
    socket.to(data.roomId).emit('user_stop_typing', data);
  });

  // Message seen
  socket.on('message_seen', (data) => {
    socket.to(data.roomId).emit('message_seen_update', data);
  });

  // Disconnect
  socket.on('disconnect', () => {
    // Remove user from online users
    for (const [userId, socketId] of onlineUsers) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit('online_users', Array.from(onlineUsers.keys()));
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// Make io accessible to routes
app.set('io', io);

// -------------------------------------------------------------------
// API Routes
// -------------------------------------------------------------------
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/posts', require('./routes/post.routes'));
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/messages', require('./routes/message.routes'));

// Setup Swagger Docs
setupSwagger(app);

// Recruiter Landing Page & Server Waking Up Message
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Nexus API Backend</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .container { text-align: center; max-width: 600px; padding: 2rem; background: #1e293b; border-radius: 1rem; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
          h1 { color: #38bdf8; margin-bottom: 1rem; }
          p { color: #cbd5e1; line-height: 1.6; }
          .btn { display: inline-block; margin-top: 1.5rem; padding: 0.75rem 1.5rem; background: #2563eb; color: #fff; text-decoration: none; border-radius: 0.5rem; font-weight: bold; transition: background 0.3s; }
          .btn:hover { background: #1d4ed8; }
          .demo-credentials { margin-top: 2rem; background: #0f172a; padding: 1rem; border-radius: 0.5rem; text-align: left; }
          code { color: #10b981; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🚀 Nexus Server is Awake!</h1>
          <p>Welcome to the Nexus backend infrastructure. The server is running successfully and ready to handle requests.</p>
          <a href="/api-docs" class="btn">Explore API with Swagger UI</a>
          <div class="demo-credentials">
            <h3>🔑 Recruiter Demo Credentials</h3>
            <p><strong>Email:</strong> <code>demo@nexus.com</code></p>
            <p><strong>Password:</strong> <code>nexus123</code></p>
          </div>
        </div>
      </body>
    </html>
  `);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err.stack);
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message,
  });
});

// -------------------------------------------------------------------
// Start Server
// -------------------------------------------------------------------
const PORT = process.env.PORT || 5000;

// Only connect DB and start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Socket.io ready for connections`);
      console.log(`🔗 Allowed origins: ${allowedOrigins.join(', ')}`);
    });
  });
}

module.exports = { app, server, io };
