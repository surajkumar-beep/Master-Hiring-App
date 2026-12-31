# Master Hiring
A job portal for job seekers, recruiters and admins.

## Features
- Email OTP and Google authentication
- Seeker profiles and resume management
- Company profiles and job posting
- Job search, saved jobs and applications
- Interview scheduling
- Real-time messaging and notifications
- Company reviews and reporting

## Tech Stack
React, Node.js, Express, PostgreSQL, Socket.IO, Firebase, Supabase and Brevo

## Setup
1. Create a PostgreSQL database named `masterhire_db`.
2. In Supabase, create a private bucket `resumes` and a public bucket `logos`.
3. Add the environment variables.

`backend/.env`
```env
PORT=5000
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/masterhire_db
OTP_SECRET=any_long_random_text
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your_verified_sender_email
FIREBASE_PROJECT_ID=project_id_from_service_account_json
FIREBASE_CLIENT_EMAIL=client_email_from_service_account_json
FIREBASE_PRIVATE_KEY="private_key_from_service_account_json"
SUPABASE_URL=your_supabase_project_url
SUPABASE_SECRET_KEY=your_supabase_secret_key
```

`frontend/.env`
```env
VITE_API_URL=http://localhost:5000/api
VITE_FIREBASE_API_KEY=apiKey_from_firebase_web_config
VITE_FIREBASE_AUTH_DOMAIN=authDomain_from_firebase_web_config
VITE_FIREBASE_PROJECT_ID=projectId_from_firebase_web_config
VITE_FIREBASE_APP_ID=appId_from_firebase_web_config
```

## Run
Backend:
```bash
cd backend
npm install
npm run dev
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.