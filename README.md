# KSB – Kigali Specialist Barista (Institutional Management System)

Developer: Hylou.noir

Full-stack app (React + Vite + Tailwind, Node/Express, MySQL/MariaDB) for managing students, staff, sponsors, school fees, payments, expenses, and lessons, packaged as an Android app with Capacitor.

## Structure
- `backend/` – Express API, MySQL migrations/seed, JWT auth, image uploads
- `frontend/` – React (Vite) + Tailwind UI + Capacitor Android project

## Prerequisites
- Node.js 20+
- MySQL 8+ or MariaDB 10+

## Backend setup
```bash
cd backend
cp .env.example .env
# edit .env with your DB credentials
npm install
npm run migrate
npm run seed
npm start
```
API defaults to port `4000` (prefix `/api`) and serves uploaded photos from `/uploads`.

Default seeded account: `hylou.noir12@gmail.com` / `Hylou.noir12` (change after first login).

## Direct access (no sign-in / sign-up screens)
- The app opens straight into the workspace via `POST /api/auth/auto-login`, which issues a JWT for the active Director (or first active user) when the request comes from localhost or the local network (`127.0.0.1`, `192.168.*`, `10.*`, `172.16–31.*`).
- Remote/public requests still require a JWT; `POST /api/auth/login` remains available for API clients.
- Accounts can be created in-app under **Admin Accounts** (`/#/users`) or in the **Staff Room** (`/#/staff`).

## Features
- **Students:** register learners with a profile picture (JPG/PNG/WebP/GIF, max 5 MB), change their photo later, and delete students with confirmation. Students with recorded payments cannot be deleted to protect financial history.
- **Staff Room (`/#/staff`):** gallery of team members showing photo, role, and experience, with add/edit/remove (deactivate) controls for Directors and Administrators.
- **Admin Accounts (`/#/users`):** create accounts with role, experience, and photo; view the account directory.

## Frontend setup
```bash
cd frontend
cp .env.example .env
# set VITE_API_URL to your API root, e.g. http://192.168.1.81:4000/api
npm install
npm run dev
```

## Android APK (Capacitor)
```bash
cd frontend
npm install
npm run build
npx cap sync android
cd android
JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 ANDROID_HOME=/home/guest/Android/Sdk ./gradlew assembleDebug
```
Copy `frontend/android/app/build/outputs/apk/debug/app-debug.apk` to install on a device. The app uses `VITE_API_URL` baked in at build time and `androidScheme: "http"` with `cleartext: true` so local-network HTTP APIs work in the WebView.

## Scripts
### Backend
- `npm start` – migrate, seed, then serve API
- `npm run dev` – nodemon
- `npm run migrate` – create DB + tables + new columns
- `npm run seed` – seed roles/perms/default admin/categories
- `npm run codes` – generate sign-up/recovery codes in `.env`
- `./start-all.sh` – start local MariaDB and API together

### Frontend
- `npm run dev`
- `npm run lint`
- `npm run build`
- `npm run cap:sync`

## Deploy the backend on Render
1. Provision an external MySQL database (for example Aiven for MySQL free tier, TiDB Serverless, or any hosted MySQL provider). Render's free plan does not include a MySQL database service.
2. In your Render Web Service: **Settings → Build & Deploy**, set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start` (Health Check Path `/api/health`).
3. In **Environment**, add: `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL` (`true` for hosted MySQL requiring TLS, otherwise `false`), `DB_SKIP_CREATE=true` if the DB user cannot run `CREATE DATABASE`, `JWT_SECRET` (long random string), `CLIENT_ORIGIN` (comma-separated frontend origins), and `PORT` (Render sets this automatically).
4. Deploy. `npm start` waits for the DB, runs non-destructive migrations/seed, then binds to `0.0.0.0:${PORT}`.
