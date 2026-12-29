# Master Hiring - Step 1

## 1. Create the database (once)
In pgAdmin: right-click Databases > Create > Database > name it `masterhire_db`.

## 2. Backend
    cd backend
    npm install
    copy .env.example .env      (Mac/Linux: cp .env.example .env)
Put your PostgreSQL password in `.env`. If it has @, # or /, write %40, %23 or %2F.

    npm run dev
Expected: `Applied V1__create_users.sql` and `API running on http://localhost:5000`.

## 3. Frontend (second terminal)
    cd frontend
    npm install
    copy .env.example .env      (Mac/Linux: cp .env.example .env)
    npm run dev
Open http://localhost:5173. It should say "Connected to masterhire_db".

## 4. Check in pgAdmin
masterhire_db > Schemas > public > Tables (right-click > Refresh): `users`, `schema_migrations`.

## What each file does
- backend/src/server.js: runs migrations, then starts the server
- backend/src/app.js: Express setup, routes, error handling
- backend/src/config/db.js: PostgreSQL connection
- backend/src/db/migrate.js: runs new SQL files once
- backend/db/migration/: your SQL files (never edit an applied one; add V2, V3 ...)
- frontend/src/main.jsx: starts React
- frontend/src/App.jsx: pages and routes
- frontend/src/services/api.js: calls to the backend
- frontend/src/styles/theme.css, app.css: all the CSS
