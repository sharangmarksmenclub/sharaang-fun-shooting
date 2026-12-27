# Sharaang Fun Shooting - Complete Hosting Guide

## Prerequisites
- GitHub account with repository
- Node.js installed (for local development)

## Step 1: Push to GitHub

```bash
# Initialize and push your code
cd "c:\Users\Kartheek Thangella\Desktop\Sharaang Fun Shooting Site"
git init
git add -A
git commit -m "Initial commit: Sharaang Fun Shooting Site"

# Create new repo on GitHub, then:
git remote add origin https://github.com/your-username/sharaang-fun-shooting.git
git push -u origin main
```

## Step 2: Create Turso Database (Free)

1. Go to [turso.tech](https://turso.tech) and sign in with GitHub
2. Click "Create database"
3. Name: `sharaang-fun-shooting`
4. Region: Select Mumbai or Singapore (closest to Bangalore)
5. Click "Create"

**Copy these:**
- **Database URL**: `libsql://your-org-name.turso.io`
- **Auth Token**: Create a read/write token, copy it immediately

## Step 3: Deploy on Render

1. Go to [dashboard.render.com](https://dashboard.render.com) and sign in with GitHub
2. Click "New +" → "Blueprint"
3. Select your `sharaang-fun-shooting` repository
4. Configure settings:
   - **Node version**: 20
   - **Plan**: Free
   - **Region**: Singapore
   - **Build command**: `npm ci --include=dev && npm run build`
   - **Start command**: `npm start`

## Step 4: Environment Variables

In the Render dashboard, add these variables:

| Variable | Value | From |
|----------|-------|------|
| `TURSO_DATABASE_URL` | `libsql://your-org-name.turso.io` | Turso step 2 |
| `TURSO_AUTH_TOKEN` | Your auth token | Turso step 2 |
| `ADMIN_PASSWORD` | `admin123` (or your choice) | Your choice |
| `SESSION_SECRET` | (auto-generated) | Render generates this |

## Step 4: Deploy

Click "Create Web Service" → Render will:
1. Build your Vite/React app
2. Start the Node.js/Express server
3. Create Turso tables and seed 5 Bangalore ranges
4. Give you a URL like: `https://sharaang-fun-shooting.onrender.com`

## Step 5: Keep It Awake (Optional)

1. Sign up at [cron-job.org](https://cron-job.org) (free)
2. Create a new job:
   - **URL**: `https://your-app.onrender.com/api/home`
   - **Interval**: Every 10 minutes
   - **Method**: GET

This prevents Render from sleeping after 15 minutes of inactivity.

## Site Access

Once deployed:
- **Public site**: `https://your-app.onrender.com`
- **Admin login**: `admin` / `admin123`
- **Trainer login**: Use admin panel to create trainer accounts
- **Range management**: Full admin panel for locations and trainers

## Troubleshooting

- **Site shows 503**: Wait 1-2 minutes, Render is still building
- **Database connection errors**: Check Turso URL and token are correct
- **Admin login fails**: Verify ADMIN_PASSWORD matches
- **Styles not loading**: Ensure `npm run build` completed successfully

## Cost Summary

| Service | Monthly Cost | Notes |
|---------|-------------|-------|
| GitHub (repo) | ₹0 | Code hosting |
| Render (Free) | ₹0 | 750 hours/month, auto-sleeps |
| Turso Free | ₹0 | 5 GB storage, 500M reads/month |
| **Total** | **₹0** | Fully free! |

## Quick Commands

```bash
# Check git status
git status

# Build locally
npm run build

# Test production build
npx serve dist -l 3000
```

---

**Your Sharaang Fun Shooting site is now fully coded and mobile-responsive!** 

The responsive design adapts from mobile (single column) to desktop (3-4 columns), with touch-friendly navigation and all features working across all devices.

---
*Generated on: 2026-12-27*