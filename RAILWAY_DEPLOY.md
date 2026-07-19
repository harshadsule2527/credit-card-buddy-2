# Deploy to Railway (Free)

## One-time setup (~5 minutes)

### 1. Push code to GitHub
Railway deploys from GitHub, so you need your code there first.

If you haven't already:
- Go to [github.com/new](https://github.com/new) and create a new **private** repository
- Follow the instructions to push your Replit project to it
  (or use the Git tab in Replit to connect a GitHub repo)

### 2. Create a Railway account
- Go to [railway.app](https://railway.app) and sign up with GitHub (free)

### 3. Create a new project on Railway
- Click **New Project → Deploy from GitHub repo**
- Select your repository
- Railway auto-detects the `railway.json` config and starts building

### 4. Add a PostgreSQL database
- In your Railway project, click **New → Database → PostgreSQL**
- Railway automatically adds `DATABASE_URL` to your service's environment variables

### 5. Set environment variables
In your Railway service settings → Variables, add:
```
NODE_ENV=production
SESSION_SECRET=<any long random string, e.g. 32+ random characters>
```

### 6. Run database migrations (first deploy only)
After the first successful deploy, open a Railway shell or use the one-time command:
- In Railway → your service → **Settings → Deploy → Start Command**, temporarily change it to:
  ```
  pnpm --filter @workspace/db run push && node --enable-source-maps artifacts/api-server/dist/index.mjs
  ```
- After the first deploy completes and tables are created, revert the start command back to:
  ```
  node --enable-source-maps artifacts/api-server/dist/index.mjs
  ```

> Alternatively: Railway provides a one-off command runner. Run `pnpm --filter @workspace/db run push` once from there.

### 7. Done!
Railway gives you a free `.railway.app` domain. Your app will be live at that URL.

---

## Free tier limits (Railway Hobby — $5/month free credit)
- $5 free credit per month (enough for a small personal app)
- PostgreSQL included
- Custom domains supported
- Auto-deploys on every GitHub push

## Redeploying after changes
Push to GitHub → Railway auto-deploys. That's it.
