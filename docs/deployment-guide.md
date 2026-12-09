# Deployment Guide — Suraksha (Neon PostgreSQL + Render Free Tier)

## 1. Prerequisites
- GitHub repository pushed on `main`: `https://github.com/Tanushree162004/Suraksha`
- Neon PostgreSQL project with rotated password and `sslmode=require` connection string
- OpenAI API key (`OPENAI_API_KEY`)
- Render account (`https://dashboard.render.com`)

## 2. Backend Service on Render (Free Web Service)
1. In Render Dashboard, click **New +** → **Web Service**.
2. Connect GitHub repository `Tanushree162004/Suraksha` (`main` branch).
3. Configure service settings:
   - **Name**: `suraksha-backend`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Instance Type**: `Free`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
4. Add **Environment Variables** (in Render Dashboard → Environment):
   - `APP_ENV` = `production`
   - `DEBUG` = `false`
   - `DATABASE_URL` = *(your Neon PostgreSQL connection string)*
   - `JWT_SECRET_KEY` = *(strong random 32+ char secret)*
   - `OPENAI_API_KEY` = *(your OpenAI secret key)*
   - `OPENAI_MODEL` = `gpt-4o-mini`
   - `CORS_ORIGINS` = `https://<your-frontend-service>.onrender.com` *(update once static site URL is created)*
5. Click **Create Web Service** and wait for `/health` to return `{"status":"ok","service":"suraksha-backend","database":"ok"}`.

> Note: Render Free Web Services sleep after 15 minutes of inactivity and take ~30–60 seconds to wake up on the first request.

## 3. Frontend Static Site on Render
1. Click **New +** → **Static Site** and select `Tanushree162004/Suraksha`.
2. Configure:
   - **Name**: `suraksha-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm ci && npm run build`
   - **Publish Directory**: `dist`
3. Add **Redirect/Rewrite Rule** (Settings → Redirects/Rewrites):
   - Source: `/*` → Destination: `/index.html` → Action: `Rewrite`
4. Add **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://<your-backend-service>.onrender.com/api/v1`
5. Deploy Static Site, then copy its public URL back into the backend's `CORS_ORIGINS` variable and redeploy the backend if needed.
