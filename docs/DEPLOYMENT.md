# 🚀 Deployment Guide — TruckApp

This guide covers deploying TruckApp on free platforms.

---

## Recommended Free Stack

| Service | Purpose | Free Tier |
|---|---|---|
| **Render.com** | Node.js backend hosting | 750 hrs/month |
| **NeonDB** | PostgreSQL database | 0.5 GB storage |
| **GitHub Pages** / **Vercel** | Frontend (optional static) | Unlimited |

---

## Step 1 — Set Up NeonDB (Database)

1. Go to [https://neon.tech](https://neon.tech) and sign up for free
2. Create a new project — name it `truckapp`
3. Copy the connection string, it looks like:
   ```
   postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/truckapp?sslmode=require
   ```
4. Open the **SQL Editor** in NeonDB and paste the contents of `backend/config/schema.sql`
5. Click **Run** to create all tables

---

## Step 2 — Deploy Backend on Render

1. Push your code to GitHub (see git setup below)
2. Go to [https://render.com](https://render.com) and sign up
3. Click **New → Web Service**
4. Connect your GitHub repository
5. Fill in the settings:
   - **Name:** `truckapp-api`
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
6. Under **Environment Variables**, add:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Your NeonDB connection string |
   | `JWT_SECRET` | A long random secret string |
   | `NODE_ENV` | `production` |
   | `PORT` | `3000` |

7. Click **Create Web Service**
8. Wait 2–3 minutes for deploy. You'll get a URL like `https://truckapp-api.onrender.com`

---

## Step 3 — Update Frontend API Base URL

If deploying frontend separately, update `frontend/js/app.js`:

```js
// Change this line:
const API_BASE = '/api';

// To your Render URL:
const API_BASE = 'https://truckapp-api.onrender.com/api';
```

If serving frontend from Express (default setup), no change needed — just deploy the whole project.

---

## Step 4 — Deploy Frontend on Vercel (Optional)

If you want to host frontend separately:

1. Go to [https://vercel.com](https://vercel.com)
2. Import your GitHub repo
3. Set **Root Directory** to `frontend`
4. No build command needed (static files)
5. Deploy!

---

## Step 5 — GitHub Setup

```bash
# In the truckapp/ root directory
git init
git add .
git commit -m "Initial commit - TruckApp v1.0"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/truckapp.git
git push -u origin main
```

---

## Environment Variables Reference

Create `backend/.env` based on `backend/.env.example`:

```env
DATABASE_URL=postgresql://user:pass@host/truckapp?sslmode=require
JWT_SECRET=some_super_long_random_string_here
PORT=3000
NODE_ENV=production
PLATFORM_FEE=10
```

> ⚠️ Never commit your `.env` file to GitHub. It's already in `.gitignore`.

---

## Health Check

After deployment, visit:
```
https://your-app.onrender.com/api/health
```

Expected response:
```json
{ "status": "ok", "message": "TruckApp API is running 🚛" }
```

---

## Troubleshooting

**App crashes on Render:**
- Check logs in Render dashboard → Logs tab
- Make sure all environment variables are set correctly

**Database connection error:**
- Verify `DATABASE_URL` includes `?sslmode=require` at the end
- Check if NeonDB project is active (free tier may sleep)

**Images not loading:**
- Render's free tier has ephemeral storage — uploaded images reset on redeploy
- For production, use Cloudinary or AWS S3 for image storage

**Cold start delay:**
- Render free tier sleeps after 15 minutes of inactivity
- First request may take 30–60 seconds to wake up
