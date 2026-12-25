# T.I.M.E MERN Full Stack User Management System

A production-quality MERN stack User Management CRUD application built for **T.I.M.E MERN FSD Exercise 01**. The project consists of two completely independent applications:

- **`frontend/`** — React + Vite + Tailwind CSS enterprise admin dashboard.
- **`backend/`** — Node.js + Express + MongoDB (Mongoose) layered REST API.

---

## Features

- **Dashboard Overview:** Live metrics for Total Users, Admin Users, Regular Users, and Recently Created Users (last 7 days).
- **User Directory Table:** Search by name/email, filter by role (`USER` / `ADMIN`), clear filters, loading/empty/error states, and delete confirmation modal.
- **Create User:** Validated form (name, email, strong password checklist, age >= 18, role defaulting to `USER`).
- **Edit User:** Update profile fields and optionally change the password (never exposes existing passwords).
- **User Details View:** Displays profile metadata and timestamps without ever exposing passwords or password hashes.
- **Secure REST API:** Layered `config -> model -> service -> controller -> routes -> middleware` architecture, `bcryptjs` hashing, unique email index, centralized error handling, and restricted CORS.
- **Automated Testing & Postman:** 26 automated backend tests (`node:test`) and an importable Postman collection covering all 26 exercise scenarios.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router 7, Axios, React Hook Form, Lucide React |
| Backend | Node.js, Express 4, MongoDB, Mongoose 8, bcryptjs, dotenv, cors, nodemon |
| Testing | Node.js built-in test runner (`node:test`), Postman v2.1 collection |

---

## Folder Structure

```text
01-MERN-USER-MANAGEMENT-EXERCISE/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controller/
│   │   └── userController.js
│   ├── middleware/
│   │   └── errorMiddleware.js
│   ├── model/
│   │   └── userSchema.js
│   ├── routes/
│   │   └── userRoute.js
│   ├── service/
│   │   └── userServices.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── .gitignore
│   ├── index.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/userApi.js
│   │   ├── components/
│   │   ├── context/ToastContext.jsx
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── postman/
│   └── MERN-FSD-User-Management.json
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with v24.16.0)
- **npm** v9+ (tested with v11.12.1)
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas cluster)

---

## Installation & Setup

### 1. Backend Setup

```bash
cd 01-MERN-USER-MANAGEMENT-EXERCISE/backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

> **Windows PowerShell:** use `Copy-Item .env.example .env` instead of `cp`.

### 2. Frontend Setup

```bash
cd 01-MERN-USER-MANAGEMENT-EXERCISE/frontend
npm install
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Running the Applications

Run frontend and backend in **two separate terminals**:

### Start Backend

```bash
cd 01-MERN-USER-MANAGEMENT-EXERCISE/backend
npm run dev       # Development with nodemon
# or
npm start         # Production start
```

Backend runs at `http://localhost:5000`. It starts listening only after MongoDB connects successfully.

### Start Frontend

```bash
cd 01-MERN-USER-MANAGEMENT-EXERCISE/frontend
npm run dev       # Vite dev server at http://localhost:5173
# or
npm run build     # Production build to dist/
npm run preview   # Preview production build
```

---

## API Endpoints

| Method | Endpoint | Description | Success Code |
|---|---|---|---|
| `GET` | `/health` | Server health check | `200` |
| `GET` | `/api/users` | Get all users (supports optional `?search=` and `?role=`) | `200` |
| `POST` | `/api/users` | Create a new user | `201` |
| `GET` | `/api/users/:id` | Get a single user by MongoDB ObjectId | `200` |
| `PATCH` | `/api/users/:id` | Partially update a user | `200` |
| `DELETE` | `/api/users/:id` | Delete a user by ID | `200` |

### Sample Requests

**Create User (`POST /api/users`)**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "Strong@123",
  "age": 24,
  "role": "USER"
}
```

**Update Age Only (`PATCH /api/users/:id`)**
```json
{
  "age": 29
}
```

### Standard Response Contract

- **201 Created:** `{ "success": true, "message": "User created successfully", "data": { ... } }`
- **200 Get All:** `{ "success": true, "count": 0, "data": [] }`
- **200 Get One:** `{ "success": true, "data": { ... } }`
- **200 Update:** `{ "success": true, "message": "User updated successfully", "data": { ... } }`
- **200 Delete:** `{ "success": true, "message": "User deleted successfully" }`
- **400 Validation Error:** `{ "success": false, "message": "Validation failed", "errors": [...] }`
- **404 Not Found:** `{ "success": false, "message": "User not found" }`
- **409 Duplicate Email:** `{ "success": false, "message": "Email already exists" }`

Passwords and password hashes are **never** returned in any API response.

---

## Running Tests & Postman

### Automated Backend Tests

```bash
cd 01-MERN-USER-MANAGEMENT-EXERCISE/backend
npm test
```

### Postman Collection (26 Test Cases)

1. Open Postman.
2. Click **Import** and select `postman/MERN-FSD-User-Management.json`.
3. Ensure the backend is running with a valid `MONGO_URI` at `http://localhost:5000`.
4. Run the collection using **Collection Runner** (tests run in sequence from `01` through `26`, reusing created user IDs via collection variables).

---

## Troubleshooting

- **Backend fails to start (`MONGO_URI environment variable is not defined`):** Make sure `backend/.env` exists and has a valid `MONGO_URI`.
- **CORS error in browser:** Verify `CLIENT_ORIGIN` in `backend/.env` matches the exact frontend origin (e.g., `http://localhost:5173`).
- **Frontend shows "Unable to reach the backend server":** Confirm the backend server is running on port `5000` and `VITE_API_BASE_URL` is set to `http://localhost:5000/api`.
- **Port already in use:** Update `PORT` in `backend/.env` (and match `VITE_API_BASE_URL` in `frontend/.env`).
