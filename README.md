<div align="center">

# 🌐 Nexus

### A Real-Time Social Media Platform with AI-Powered Friend Suggestions

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7+-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.7-010101?style=for-the-badge&logo=socket.io)](https://socket.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**[Live Demo](#) · [API Docs](#api-endpoints) · [Load Tests](load-test/README-loadtest.md) · [Deployment Guide](DEPLOYMENT.md)**

> ⚠️ **Live demo link will be added after deployment.**

</div>

---

## 🎯 Why I Built This

### Problem Statement

Modern social platforms are monolithic, closed-source, and opaque about how they handle real-time communication at scale. Most portfolio projects demonstrate CRUD operations but fail to address the engineering challenges that matter in production: **WebSocket reliability**, **concurrent user management**, **intelligent content delivery**, and **deployment orchestration**.

### Learning Goals

- **Architect a real-time system** — not just REST endpoints, but persistent bidirectional communication with Socket.io, handling typing indicators, presence detection, and message delivery status.
- **Build an AI-ready feature pipeline** — implement a friend suggestion engine with a mock fallback that can be swapped for OpenAI/Hugging Face with zero code changes.
- **Practice production engineering** — Docker containerization, CI/CD pipelines, load testing with k6, and multi-platform deployment (Render + Vercel).
- **Master state management at scale** — Redux Toolkit for predictable client state across real-time events, optimistic updates, and error recovery.

---

## 🏗️ Technical Deep Dive

### Real-Time Messaging Architecture

```
┌──────────────┐         ┌──────────────────────────────────────┐
│   Client A   │◄──ws──► │           Express Server             │
│  (React +    │         │  ┌────────────┐  ┌───────────────┐   │
│   Socket.io) │         │  │  Socket.io  │  │  REST API     │   │
└──────────────┘         │  │  Server     │  │  (Express)    │   │
                         │  │             │  │               │   │
┌──────────────┐         │  │  • Rooms    │  │  • Auth       │   │
│   Client B   │◄──ws──► │  │  • Events   │  │  • Users      │   │
│  (React +    │         │  │  • Presence │  │  • Posts      │   │
│   Socket.io) │         │  └──────┬─────┘  │  • Chat       │   │
└──────────────┘         │         │        └───────┬───────┘   │
                         │         │                │           │
                         │         ▼                ▼           │
                         │  ┌──────────────────────────────┐    │
                         │  │         MongoDB               │    │
                         │  │  • Users   • Messages         │    │
                         │  │  • Posts   • Chats            │    │
                         │  │  • Stories (TTL: 24h)         │    │
                         │  └──────────────────────────────┘    │
                         └──────────────────────────────────────┘
```

**Key Design Decisions:**

| Decision | Rationale |
|----------|-----------|
| Socket.io over raw WebSocket | Built-in reconnection, room management, and fallback to long-polling |
| JWT over sessions | Stateless auth enables horizontal scaling without sticky sessions |
| MongoDB TTL for Stories | Auto-expiry at the database level — zero application-side cron jobs |
| Aggregation pipeline for suggestions | Computed `mutualFollowers` score server-side to avoid N+1 queries |

### Redux State Management

```
┌─────────────────────────────────────────┐
│              Redux Store                 │
│                                         │
│  auth: {                                │
│    user: { _id, username, token }       │
│    isAuthenticated: boolean             │
│    loading: boolean                     │
│  }                                      │
│                                         │
│  posts: {                               │
│    feed: Post[]                         │
│    pagination: { page, total, pages }   │
│    loading: boolean                     │
│  }                                      │
│                                         │
│  chat: {                                │
│    conversations: Chat[]                │
│    activeChat: chatId                   │
│    messages: { [chatId]: Message[] }    │
│    onlineUsers: string[]               │
│    typingUsers: { [chatId]: string[] }  │
│  }                                      │
│                                         │
│  suggestions: {                         │
│    users: User[]                        │
│    mode: 'ai' | 'mock' | 'demo'        │
│    loading: boolean                     │
│  }                                      │
└─────────────────────────────────────────┘
```

### JWT Authentication Flow

```
Register/Login                    Protected Request
     │                                  │
     ▼                                  ▼
[Client sends                   [Client sends req
 credentials]                    with Bearer token]
     │                                  │
     ▼                                  ▼
[Server validates] ──────► [Auth middleware extracts
     │                      & verifies JWT]
     ▼                                  │
[bcrypt hash (12 rounds)               ▼
 + JWT sign (HS256)]            [Attach user to req]
     │                                  │
     ▼                                  ▼
[Return token + user]           [Route handler executes]
```

### AI Friend Suggestions Pipeline

```
GET /api/users/suggestions
         │
         ▼
  ┌─────────────┐     ┌──────────────────────────┐
  │ OPENAI_API  │ YES │  AI Mode                  │
  │ _KEY set?   ├────►│  1. Fetch 20 candidates   │
  └──────┬──────┘     │  2. Send to GPT-3.5       │
         │ NO         │  3. Return top 5 by        │
         ▼            │     bio similarity          │
  ┌──────────────┐    └──────────────────────────┘
  │ Mock Mode    │               │
  │ Aggregation  │               ▼
  │ Pipeline:    │         ┌──────────┐
  │ 1. Exclude   │         │ Fallback │
  │    followed  │◄────────│ on error │
  │ 2. Compute   │         └──────────┘
  │    mutual    │
  │    score     │
  │ 3. Sort &    │
  │    limit 5   │
  └──────────────┘
```

---

## 📊 Performance Benchmarks

> Run the k6 load tests and fill in the results. See [load-test/README-loadtest.md](load-test/README-loadtest.md).

| Metric | Target | Actual |
|--------|--------|--------|
| Feed response time (p95) | < 1,000ms | _Run `k6 run load-test/feed-test.js`_ |
| WebSocket connect time (p95) | < 2,000ms | _Run `k6 run load-test/websocket-chat-test.js`_ |
| Message send latency (p95) | < 500ms | — |
| Max concurrent WebSocket users | 500 | — |
| Feed throughput (req/s) | > 100 | — |
| Error rate under load | < 5% | — |

---

## ✨ Features

| Feature | Description | Status |
|---------|-------------|--------|
| 🔐 JWT Authentication | Register, login, token refresh with bcrypt (12 rounds) | ✅ |
| 💬 Real-time Chat | Socket.io rooms, typing indicators, seen status, presence | ✅ |
| 📰 News Feed | Paginated feed with like, comment, delete | ✅ |
| 📸 24h Stories | Auto-expiring stories with MongoDB TTL indexes | ✅ |
| 🤖 AI Friend Suggestions | Mock engine + OpenAI-ready with graceful fallback | ✅ |
| 👤 User Profiles | Follow/unfollow, bio, profile pictures via Cloudinary | ✅ |
| 🐳 Docker Support | Multi-stage builds, docker-compose with MongoDB | ✅ |
| 🧪 Unit Tests | Jest (backend) + React Testing Library (frontend) | ✅ |
| ⚡ Load Tests | k6 scripts for WebSocket and REST endpoints | ✅ |
| 🚀 CI/CD | GitHub Actions pipeline for automated testing | ✅ |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, Redux Toolkit | SPA with predictable state management |
| **Styling** | Tailwind CSS, Custom CSS | Utility-first with custom component styles |
| **Real-time** | Socket.io 4.7 | Bidirectional WebSocket communication |
| **Backend** | Node.js 18+, Express 4 | REST API + WebSocket server |
| **Database** | MongoDB 7+ (Mongoose 7) | Document store with TTL indexes |
| **Auth** | JWT (jsonwebtoken), bcryptjs | Stateless authentication |
| **Media** | Cloudinary | Image/video upload and CDN |
| **Testing** | Jest, Supertest, React Testing Library | Unit + integration tests |
| **Load Testing** | k6 (Grafana) | Performance benchmarking |
| **CI/CD** | GitHub Actions | Automated test pipeline |
| **Deployment** | Render (backend), Vercel (frontend) | Cloud hosting |
| **Containers** | Docker, Docker Compose | Local development + self-hosted deployment |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or [Atlas](https://cloud.mongodb.com) free tier)
- [Cloudinary](https://cloudinary.com) account (free)

### 1. Clone & Install

```bash
git clone https://github.com/Aryan-707/Nexus.git
cd Nexus

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment

```bash
# From project root
cp .env.example server/.env
```

Edit `server/.env` with your values:

```env
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
CLIENT_URL=http://localhost:3000
```

### 3. Run Locally

```bash
# Terminal 1: Start backend
cd server
npm run dev

# Terminal 2: Start frontend
cd client
npm start
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Run with Docker (Alternative)

```bash
docker-compose up --build
```

---

## 🧪 Running Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test

# Load tests (requires k6)
k6 run load-test/feed-test.js
k6 run load-test/websocket-chat-test.js
```

---

## 📡 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | ❌ |
| POST | `/api/auth/login` | Login & get token | ❌ |
| GET | `/api/auth/me` | Get current user | ✅ |
| GET | `/api/users/suggestions` | AI friend suggestions | ✅ |
| GET | `/api/users/search?q=` | Search users | ✅ |
| GET | `/api/users/:id` | Get user profile | ✅ |
| PUT | `/api/users/:id/follow` | Follow/unfollow user | ✅ |
| POST | `/api/posts` | Create post | ✅ |
| GET | `/api/posts/feed` | Get paginated feed | ✅ |
| PUT | `/api/posts/:id/like` | Like/unlike post | ✅ |
| POST | `/api/posts/:id/comment` | Comment on post | ✅ |
| DELETE | `/api/posts/:id` | Delete post | ✅ |
| POST | `/api/chat` | Create/get chat | ✅ |
| GET | `/api/chat` | List user chats | ✅ |
| POST | `/api/messages` | Send message | ✅ |
| GET | `/api/messages/:chatId` | Get chat messages | ✅ |
| GET | `/api/health` | Health check | ❌ |

---

## 📁 Project Structure

```
Nexus/
├── client/                      # React frontend
│   ├── src/
│   │   ├── components/          # Reusable components
│   │   │   └── FriendSuggestions/  # AI suggestion sidebar
│   │   ├── pages/
│   │   │   └── auth/            # Login/Register pages
│   │   ├── redux/               # Redux store & slices
│   │   ├── App.js               # Root component with routing
│   │   └── index.js             # Entry point
│   ├── Dockerfile               # Multi-stage frontend build
│   └── package.json
├── server/                      # Express backend
│   ├── config/                  # DB & Cloudinary config
│   ├── controllers/             # Route handlers
│   ├── middleware/               # JWT auth middleware
│   ├── models/                  # Mongoose schemas
│   ├── routes/                  # API route definitions
│   ├── server.js                # Entry point + Socket.io
│   ├── Dockerfile               # Backend container
│   └── package.json
├── test/                        # Shared test utilities
├── load-test/                   # k6 performance scripts
├── .github/workflows/ci.yml     # GitHub Actions CI/CD
├── docker-compose.yml           # Full-stack Docker setup
├── render.yaml                  # Render deployment blueprint
├── vercel.json                  # Vercel frontend config
├── .env.example                 # Environment template
├── DEPLOYMENT.md                # Deployment guide
└── README.md                    # This file
```

---

## 🔮 Future Improvements

- [ ] **Redis caching** — Cache feed queries and suggestions for sub-50ms responses
- [ ] **Message encryption** — End-to-end encryption using Signal Protocol
- [ ] **React Native mobile app** — Share business logic with the web client
- [ ] **GraphQL API** — Replace REST for more efficient data fetching
- [ ] **Media processing pipeline** — Image compression, video transcoding via FFmpeg
- [ ] **Push notifications** — Firebase Cloud Messaging for mobile + web
- [ ] **Rate limiting** — Express rate limiter to prevent abuse
- [ ] **Elasticsearch** — Full-text search across posts and users
- [ ] **Horizontal scaling** — Redis adapter for Socket.io to support multi-instance
- [ ] **OpenTelemetry observability** — Distributed tracing across services

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ using the MERN Stack**

[⬆ Back to Top](#-Nexus)

</div>
