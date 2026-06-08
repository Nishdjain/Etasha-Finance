# Etasha Finance — Deploy Guide
## Get your app live on the internet in ~5 minutes (free, no coding needed)

---

## What you need
- A GitHub account (free) → github.com
- A Vercel account (free) → vercel.com

---

## Step 1 — Upload the code to GitHub

1. Go to **github.com** and sign in (or create a free account)
2. Click the **+** button (top right) → **New repository**
3. Name it: `etasha-finance`
4. Leave everything else as default → click **Create repository**
5. On the next page, click **uploading an existing file**
6. Drag and drop the entire `etasha-finance` folder contents:
   - `index.html`
   - `vite.config.js`
   - `package.json`
   - The `src/` folder (with `main.jsx`, `App.jsx`, `index.css`)
7. Click **Commit changes**

---

## Step 2 — Deploy on Vercel

1. Go to **vercel.com** and sign in with your GitHub account
2. Click **Add New Project**
3. Find `etasha-finance` in the list → click **Import**
4. Vercel will auto-detect it's a Vite project — leave all settings as default
5. Click **Deploy**
6. Wait ~60 seconds ✓

You'll get a live URL like: **etasha-finance.vercel.app**

---

## Step 3 — Add to your phone home screen

### iPhone:
1. Open the URL in Safari
2. Tap the Share button (square with arrow)
3. Tap **Add to Home Screen**
4. Name it "Etasha Finance" → tap Add

### Android:
1. Open in Chrome
2. Tap the 3-dot menu
3. Tap **Add to Home screen**

---

## Your data
- All entries save automatically in your browser's local storage
- Data stays on each device — if you want it to sync across devices in the future, let Nishtha know and we can add a backend

---

## Updating the app later
If you want new features added, just share the updated files and re-upload to GitHub — Vercel redeploys automatically.
