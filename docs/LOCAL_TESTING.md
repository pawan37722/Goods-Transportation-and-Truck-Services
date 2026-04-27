# 🧪 Local Testing Guide — TruckApp

This guide will help you run TruckApp on your local machine for development and testing.

---

## Prerequisites

Make sure these are installed on your system:

| Tool | Version | Check with |
|---|---|---|
| Node.js | v18+ (v24 recommended) | `node -v` |
| npm | v9+ | `npm -v` |
| Git | Any | `git --version` |
| PostgreSQL | NeonDB (cloud) or local | — |

---

## Step 1 — Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/truckapp.git
cd truckapp
```

---

## Step 2 — Set Up the Database

### Option A: Use NeonDB (Recommended — Free Cloud DB)

1. Sign up at [https://neon.tech](https://neon.tech)
2. Create a project named `truckapp`
3. Copy your connection string
4. Open the NeonDB SQL Editor and run the schema:
   - Copy everything from `backend/config/schema.sql`
   - Paste and click Run

### Option B: Local PostgreSQL

```bash
# Create database
psql -U postgres
CREATE DATABASE truckapp;
\q

# Run schema
psql -U postgres -d truckapp -f backend/config/schema.sql
```

Local connection string:
```
postgresql://postgres:yourpassword@localhost:5432/truckapp
```

---

## Step 3 — Install Backend Dependencies

```bash
cd backend
npm install
```

This installs: express, pg, bcryptjs, jsonwebtoken, multer, cors, dotenv, nodemon

---

## Step 4 — Create .env File

```bash
# Inside backend/ folder
cp .env.example .env
```

Now open `backend/.env` and fill in your values:

```env
DATABASE_URL=postgresql://username:password@host/truckapp?sslmode=require
JWT_SECRET=my_secret_key_for_local_testing_123
PORT=3000
NODE_ENV=development
PLATFORM_FEE=10
```

> For NeonDB, make sure to add `?sslmode=require` at the end of the URL.

---

## Step 5 — Start the Server

```bash
# From inside backend/ folder

# Development mode (auto-restart on file change)
npm run dev

# OR Production mode
npm start
```

You should see:
```
✅ Connected to PostgreSQL (NeonDB)
🚛 TruckApp Server running on http://localhost:3000
📦 Environment: development
```

---

## Step 6 — Open the App

Open your browser and go to:
```
http://localhost:3000
```

You'll see the TruckApp landing page.

---

## Testing the Full Flow

### Test as a Customer:
1. Go to landing page → click **I'm a Customer**
2. Register with name, phone, email, password
3. You'll be redirected to the Customer Dashboard
4. Click **Book a Truck**
5. Fill in goods details → select vehicle type → enter distance
6. Click **Use My Location** (or it auto-uses Ludhiana coordinates in demo)
7. Search for drivers (need a driver to be online first)

### Test as a Driver:
1. Open a new incognito window
2. Go to `http://localhost:3000`
3. Register as a Driver — fill personal info + truck details
4. Login and go to Driver Dashboard
5. Click the big **Go Online** button (allow location access)
6. Now the driver shows up in customer search!

### Test Ride Flow:
1. Customer finds driver → selects → confirms booking
2. Driver sees it under **Ride Requests** → click **Accept**
3. Driver clicks **Start Ride**
4. Driver clicks **Complete Ride**
5. Customer can now rate the driver ⭐

---

## API Testing with Postman / curl

### Register
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","phone":"9876543210","email":"test@test.com","password":"test123","role":"customer"}'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test123"}'
```

### Health Check
```bash
curl http://localhost:3000/api/health
```

---

## Project Ports

| Service | Port |
|---|---|
| Express Backend | 3000 |
| Frontend (served by Express) | 3000 |

Everything runs on a single port — Express serves both API and frontend.

---

## Common Issues

**`Cannot connect to database`**
- Check your `DATABASE_URL` in `.env`
- Make sure NeonDB project is not paused
- Try adding `?sslmode=require` to the end

**`Module not found`**
- Run `npm install` again inside `backend/` folder

**`Port 3000 already in use`**
- Change `PORT=3001` in your `.env` file
- Or kill the process: `npx kill-port 3000`

**Location not working**
- Browser requires HTTPS for geolocation on non-localhost URLs
- On `localhost`, it works fine without HTTPS

**Images not saving**
- The `backend/uploads/trucks/` folder is auto-created on first run
- Make sure you have write permissions in the `backend/` folder

---

## Resetting the Database

If you want to start fresh:

```sql
-- Run in NeonDB SQL Editor or psql
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS rides CASCADE;
DROP TABLE IF EXISTS driver_availability CASCADE;
DROP TABLE IF EXISTS driver_profiles CASCADE;
DROP TABLE IF EXISTS customer_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
```

Then re-run `schema.sql`.
