# Full-Stack Authentication App

A clean, full-stack authentication application built with **React (Vite)**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)** using **JWT** tokens stored in **HTTP-only cookies** and **bcrypt** password hashing.

## Features

- **User Registration & Login**: Client/server validation, password strength rules, show/hide password toggle, Remember Me (30-day vs. session cookie), and inline password reset request.
- **Protected Dashboard**: Displays user profile details (`name`, `email`, optional `phone`, and account creation date) and blocks unauthenticated access.
- **Security Controls**: `bcryptjs` password hashing, HTTP-only JWT cookies, generic login error messages, `helmet`, `cors` allowlist with credentials, and login rate limiting.

## Tech Stack

- **Frontend:** React, Vite, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JSON Web Token, bcryptjs, dotenv, CORS, Cookie-Parser, Helmet, Express Rate Limit

## Project Structure

```text
├── backend/
│   ├── config/db.js               # MongoDB connection helper
│   ├── controllers/authController.js
│   ├── middleware/authMiddleware.js
│   ├── models/User.js             # User schema & bcrypt hashing
│   ├── routes/authRoutes.js       # Auth routes & login rate limiter
│   ├── tests/auth.test.js         # Backend API integration tests
│   ├── utils/generateToken.js     # JWT & cookie helpers
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/Navbar.jsx
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   │   ├── DashboardPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   └── RegisterPage.jsx
    │   ├── routes/ProtectedRoute.jsx
    │   ├── services/api.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** running locally on `127.0.0.1:27017`

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

- **macOS / Linux:** `cp .env.example .env`
- **Windows PowerShell:** `Copy-Item .env.example .env`

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/authentication_db
JWT_SECRET=your_secure_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

> Replace `JWT_SECRET` with a strong random secret before running in production.

Start the backend:

```bash
npm run dev
```

Backend runs on `http://localhost:5000`.

### 2. Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Optionally copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api`) if your API runs on a different URL.

Frontend runs on `http://localhost:5173`.

## Scripts & Testing

```bash
# Backend integration tests (requires MongoDB running locally)
cd backend
npm test

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```

## API Endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server & MongoDB connection status |
| `POST` | `/auth/register` | Public | Register user (`name`, `email`, optional `phone`, `password`) |
| `POST` | `/auth/login` | Public | Verify credentials & set HTTP-only JWT cookie |
| `POST` | `/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/auth/me` | Cookie | Fetch currently authenticated user |
| `POST` | `/auth/forgot-password` | Public | Generate a 15-minute password reset token |
| `POST` | `/auth/reset-password/:token` | Public | Reset password using a valid reset token |
