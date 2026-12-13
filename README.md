# Kelaginamani Family Vault

Private document vault built for the Kelaginamani family — designed with elder-friendly navigation, Kannada and English language support, offline phone storage, and WhatsApp sharing.

## Architecture

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, `react-i18next` (`en.json` & `kn.json`), `pdf-lib` (client-side image compression + multi-photo to PDF), `vite-plugin-pwa`, Web Crypto + IndexedDB encrypted offline vault.
- **Backend (`server/`)**: Node.js, Express, MongoDB (Mongoose), `bcryptjs`, JWT in `httpOnly` cookies, Helmet, strict CORS, rate limiting, Multer (25 MB limit + magic-byte validation), Cloudflare R2 / AWS S3 private bucket with 5-minute signed URLs, daily expiry reminder cron job.

---

## Local Setup

### 1. Prerequisites
- Node.js 20+
- MongoDB (local MongoDB Community Server or a free MongoDB Atlas cluster)
- Optional for production storage: Cloudflare R2 or AWS S3 private bucket (for local testing you can set `STORAGE_DRIVER=local` in `server/.env`)

### 2. Configure Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
```

Edit `server/.env`:
- Set `MONGO_URI` to your MongoDB Atlas or local MongoDB URI.
- Set a strong random `JWT_SECRET` (64+ characters).
- For local development without Cloudflare R2, set `STORAGE_DRIVER=local`. For production, keep `STORAGE_DRIVER=s3` and fill in `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`.

Seed initial households & users:
```bash
npm run seed
```

Default seeded accounts (change passwords immediately after first login):
- **Admin**: mobile `9900000001`, password from `SEED_ADMIN_PASSWORD` (default `Kelaginamani@Admin2026!`)
- **Sample Head (Main House)**: mobile `9900000002`, password `Family@1234`
- **Sample Member (Main House)**: mobile `9900000003`, password `Family@1234`
- **Sample Head (Bengaluru Branch)**: mobile `9900000004`, password `Family@1234`

Start the API server:
```bash
npm run dev
```

### 3. Configure Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Running Tests

Backend integration & security tests (uses an isolated in-memory MongoDB instance):
```bash
cd server
npm test
```

Frontend production build check:
```bash
cd client
npm run build
```

---

## Nightly MongoDB Backups & Restore

Create a timestamped JSON/EJSON backup of all collections (`households`, `users`, `documents`, `sharelinks`, `activitylogs`):
```bash
cd server
npm run backup
```
To enable automated nightly backups at 2:00 AM inside the Node process, set `ENABLE_NIGHTLY_BACKUP=true` in `server/.env` (and also enable MongoDB Atlas Continuous/Cloud Backups in production).

To restore from a backup folder:
```bash
cd server
npm run restore -- ./backups/backup-<timestamp>
```

---

## Deployment on Render (Recommended — Single Web Service)

This repository includes [render.yaml](render.yaml) and root scripts (`npm run build` & `npm start`) so one Render Web Service serves both the React PWA and the Express API on the same HTTPS domain (avoiding mobile Safari/Chrome third-party cookie issues):

1. Push to GitHub and create a **New Web Service** on Render connected to your repository.
2. **Build Command**: `npm run build`
3. **Start Command**: `npm start`
4. Set environment variables on Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong 64+ char secret>`
   - `CLIENT_URL=https://<your-render-app>.onrender.com`
   - `STORAGE_DRIVER=s3` (with `S3_ENDPOINT`, `S3_REGION=auto`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`)
5. *(Note on Render storage)*: Render's local disk is ephemeral on free tier restarts, so configure Cloudflare R2 or AWS S3 (`STORAGE_DRIVER=s3`) for permanent document storage in production.

### Alternative: Split Deployment (Backend on Render/Railway + Frontend on Vercel/Netlify)
1. Set `SERVE_CLIENT=false` and `CROSS_SITE_COOKIES=true` on the backend service, and set `CLIENT_URL` to your frontend domain.
2. In `client/`, build with `npm run build` (`dist/`), set `VITE_API_BASE_URL` to your backend URL, and add an SPA rewrite (`/* -> /index.html`).
