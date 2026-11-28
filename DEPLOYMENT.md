# Zero-Trust Access Control System — Deployment Guide

This guide covers step-by-step instructions for deploying the **Zero-Trust Access Control System** to free cloud platforms (Render + Vercel / Netlify), Railway, or using Docker.

---

## Architecture Overview

- **Backend:** FastAPI (Python 3.11/3.13) with SQLite (WAL mode) / PostgreSQL support
- **Frontend:** React 18 + Vite SPA with Tailwind-like styling, Axios, Recharts
- **Security & RBAC:** JWT authentication, bcrypt password hashing, dynamic risk engine

---

## Option 1: Render (Backend) + Vercel (Frontend) — ⭐ Recommended Free Setup

### Step 1: Push your project to GitHub
If you haven't pushed the project to GitHub yet:
```bash
git init
git add .
git commit -m "Production deployment setup"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

---

### Step 2: Deploy Backend on Render (Free)

1. Sign up / Log in to [Render](https://render.com/).
2. In the Render Dashboard, click **New +** and select **Web Service**.
3. Connect your GitHub repository.
4. Configure the Web Service settings:
   - **Name:** `zerotrust-backend` (or your choice)
   - **Region:** Any region near you (e.g., Oregon or Frankfurt)
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
5. Under **Environment Variables**, add:
   - `PYTHON_VERSION`: `3.11.9`
   - `CORS_ORIGINS`: `*` *(or your Vercel frontend URL once deployed)*
   - `SECRET_KEY`: *Enter a long random string (e.g. `ztr-prod-sec-key-83921749104`)*
6. Click **Create Web Service**.
7. Once deployed, Render will provide your public backend URL, for example:  
   `https://zerotrust-backend-xxxx.onrender.com`
8. Test that it is operational by opening `https://zerotrust-backend-xxxx.onrender.com/docs` in your browser. (The database and demo accounts auto-seed on first launch!)

---

### Step 3: Deploy Frontend on Vercel (Free)

1. Sign up / Log in to [Vercel](https://vercel.com/).
2. Click **Add New...** → **Project**.
3. Import your GitHub repository.
4. Configure the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click Edit and select `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Expand **Environment Variables** and add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://zerotrust-backend-xxxx.onrender.com` *(your Render backend URL without trailing slash)*
6. Click **Deploy**.
7. In ~60 seconds, Vercel will give you a live production URL (e.g., `https://zerotrust-frontend.vercel.app`).

---

## Option 2: 1-Click Render Blueprint (Frontend + Backend)

A `render.yaml` configuration is included in this repository.

1. Go to [Render Blueprints](https://dashboard.render.com/blueprints).
2. Connect your repository. Render will automatically read `render.yaml` and configure:
   - `zerotrust-backend` (Python Web Service)
   - `zerotrust-frontend` (Static Site with SPA rewrite rules)
3. Click **Apply** to deploy both simultaneously.

---

## Option 3: Deploy using Docker & Docker Compose

If you have a Linux VPS (AWS EC2, DigitalOcean, Hetzner, etc.) or want to run a local containerized production environment:

1. Clone repository on the server.
2. Run:
   ```bash
   docker-compose up --build -d
   ```
3. The frontend is accessible at `http://<server-ip>:5173` (or port 80 if configured).
4. The backend API is at `http://<server-ip>:8000`.

---

## Default Demo User Credentials

The database automatically initializes with demo personas for evaluation:

| Role | Username | Password | Notes |
|------|----------|----------|-------|
| **Admin** | `admin` | `Admin@1234` | Full access to Policy Engine, Risk Simulator, Device Manager, Logs |
| **User (Standard)** | `alice` | `Alice@1234` | Corporate laptop, low-risk baseline persona |
| **User (Risky Context)** | `bob` | `Bob@12345` | Untrusted / compromised device, high-risk persona |
