# Full-Stack Authentication System

A simple full-stack authentication app built with **React (Vite)**, **Node.js**, **Express.js**, and **MongoDB** using **JWT** in **HTTP-only cookies** and **bcrypt** password hashing.

## Tech Stack

- **Frontend:** React, Vite, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, CORS, Cookie-Parser, Express Rate Limit

## Folder Structure

```text
├── backend/
│   ├── config/db.js
│   ├── controllers/authController.js
│   ├── middleware/authMiddleware.js
│   ├── models/User.js
│   ├── routes/authRoutes.js
│   ├── tests/auth.test.js
│   ├── utils/generateToken.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── assets/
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

## Setup & Run

Make sure **Node.js** and **MongoDB** (`127.0.0.1:27017`) are running locally.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Update `JWT_SECRET` in `backend/.env` with a strong secret before deploying. Server runs on `http://localhost:5000`.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:5173`.

### 3. Run Backend Tests

```bash
cd backend
npm test
```

## API Endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Server and MongoDB status |
| `POST` | `/auth/register` | No | Register a new user (`name`, `email`, optional `phone`, `password`) |
| `POST` | `/auth/login` | No | Login and set `sentinel_auth_token` HTTP-only cookie |
| `POST` | `/auth/logout` | No | Clear the authentication cookie |
| `GET` | `/auth/me` | Cookie | Return the logged-in user's details |
| `POST` | `/auth/forgot-password` | No | Generate a 15-minute password reset token |
| `POST` | `/auth/reset-password/:token` | No | Reset password using the reset token |
