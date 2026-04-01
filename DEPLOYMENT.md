# 🚀 Nexus Deployment Guide

Complete instructions for deploying Nexus to **Render** (backend) and **Vercel** (frontend).

---

## Prerequisites

- GitHub account with the repository pushed
- [MongoDB Atlas](https://cloud.mongodb.com) cluster (free tier works)
- [Cloudinary](https://cloudinary.com) account (free tier)
- [Render](https://render.com) account (free tier)
- [Vercel](https://vercel.com) account (free)

---

## Step 1: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://cloud.mongodb.com) and create a free cluster.
2. Create a database user with read/write permissions.
3. Whitelist all IPs: `0.0.0.0/0` (for Render access).
4. Get your connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/Nexus?retryWrites=true&w=majority
   ```

---

## Step 2: Set Up Cloudinary

1. Sign up at [Cloudinary](https://cloudinary.com).
2. From your dashboard, copy:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## Step 3: Deploy Backend to Render

### Option A: Blueprint (Recommended)

1. Go to [Render Dashboard](https://dashboard.render.com).
2. Click **"New" → "Blueprint"**.
3. Connect your GitHub repo — Render will auto-detect `render.yaml`.
4. Fill in the environment variables when prompted:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `CLIENT_URL` — your Vercel frontend URL (set after Step 4)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
5. Click **"Apply"** and wait for deployment.

### Option B: Manual Setup

1. Go to [Render Dashboard](https://dashboard.render.com).
2. Click **"New" → "Web Service"**.
3. Connect your GitHub repository.
4. Configure:
   - **Name**: `Nexus-api`
   - **Region**: Oregon (US West)
   - **Branch**: `main`
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Add environment variables:
   ```
   NODE_ENV=production
   PORT=5000
   MONGO_URI=<your_mongodb_uri>
   JWT_SECRET=<generate_a_strong_secret>
   JWT_EXPIRE=7d
   CLIENT_URL=<your_vercel_url>
   CLOUDINARY_CLOUD_NAME=<your_cloud_name>
   CLOUDINARY_API_KEY=<your_api_key>
   CLOUDINARY_API_SECRET=<your_api_secret>
   ```
6. Click **"Create Web Service"**.

### Verify Backend

Visit: `https://your-render-url.onrender.com/api/health`

You should see:
```json
{
  "status": "ok",
  "timestamp": "2024-...",
  "uptime": 123.456,
  "environment": "production"
}
```

---

## Step 4: Deploy Frontend to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New" → "Project"**.
3. Import your GitHub repository.
4. Configure:
   - **Framework**: Create React App
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`
5. Add environment variables:
   ```
   REACT_APP_API_URL=https://your-render-url.onrender.com
   REACT_APP_SOCKET_URL=https://your-render-url.onrender.com
   ```
6. Click **"Deploy"**.

---

## Step 5: Update CORS on Backend

After getting your Vercel URL (e.g., `https://Nexus.vercel.app`):

1. Go to your Render service → **Environment**.
2. Update `CLIENT_URL` to your Vercel URL.
3. Render will auto-redeploy.

---

## Step 6: Verify Full Deployment

1. Visit your Vercel URL.
2. Register a new account.
3. Test real-time messaging by opening two browser tabs.
4. Check friend suggestions on the sidebar.

---

## Docker Deployment (Alternative)

For self-hosted deployment, use Docker Compose:

```bash
# Clone the repository
git clone https://github.com/Aryan-707/Nexus.git
cd Nexus

# Create .env file from template
cp .env.example .env
# Edit .env with your values

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

The app will be available at:
- Frontend: `http://localhost:80`
- Backend API: `http://localhost:5000`
- MongoDB: `localhost:27017`

---

## Troubleshooting

| Issue | Solution |
|-------|---------|
| CORS errors | Ensure `CLIENT_URL` on Render matches your Vercel URL exactly |
| MongoDB connection timeout | Whitelist `0.0.0.0/0` in Atlas Network Access |
| Socket.io not connecting | Ensure `REACT_APP_SOCKET_URL` points to the Render backend |
| Build failures on Vercel | Check that root directory is set to `client` |
| 502 errors on Render | Check Render logs; ensure `PORT` env var is set |

---

## Environment Variables Reference

| Variable | Where | Required | Description |
|----------|-------|----------|-------------|
| `NODE_ENV` | Backend | Yes | `production` or `development` |
| `PORT` | Backend | Yes | Server port (default: 5000) |
| `MONGO_URI` | Backend | Yes | MongoDB connection string |
| `JWT_SECRET` | Backend | Yes | Secret for JWT signing |
| `JWT_EXPIRE` | Backend | No | Token expiry (default: 7d) |
| `CLIENT_URL` | Backend | Yes | Frontend URL for CORS |
| `CLOUDINARY_CLOUD_NAME` | Backend | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Backend | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Backend | Yes | Cloudinary API secret |
| `OPENAI_API_KEY` | Backend | No | For AI friend suggestions |
| `REACT_APP_API_URL` | Frontend | Yes | Backend API URL |
| `REACT_APP_SOCKET_URL` | Frontend | Yes | Socket.io server URL |
