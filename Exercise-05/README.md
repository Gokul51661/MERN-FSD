# Exercise 05 — MERN Loan Request Workflow

**T.I.M.E — MERN Full Stack Development, Exercise 05**

> **PDF Verification Notice:** `MERN-FSD_05_Request_Workflow_Problem_Statement.pdf` was not attached or found in the repository or parent `T.I.M.E` folder during implementation. This standalone project implements every requirement provided in the prompt specification. Exact verification against the PDF text remains pending until the PDF is provided.

## 1. Project Overview

A standalone full-stack loan request workflow application built from scratch in `05-MERN-REQUEST-WORKFLOW-EXERCISE/` with:

- **`server/`**: Express 4, MongoDB Atlas (Mongoose 8), bcryptjs, JWT in HttpOnly cookies, cookie-parser, dotenv.
- **`client/`**: React 19, Vite 6, React Router 7 (`^7.18.4`), Axios `1.22.0` (exact pin), plain CSS.

No code was copied from Exercises 01–04, and no existing exercise folders were modified.

## 2. Folder Structure

```text
05-MERN-REQUEST-WORKFLOW-EXERCISE/
├── server/
│   ├── config/db.js
│   ├── controller/
│   │   ├── authController.js
│   │   └── requestController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── model/
│   │   ├── userSchema.js
│   │   └── requestSchema.js
│   ├── routes/
│   │   ├── authRoute.js
│   │   └── requestRoute.js
│   ├── scripts/createAdmin.js
│   ├── service/
│   │   ├── authServices.js
│   │   └── requestServices.js
│   ├── tests/workflow.test.js
│   ├── utils/generateToken.js
│   ├── index.js
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axiosClient.js
│   │   │   ├── authApi.js
│   │   │   └── requestApi.js
│   │   ├── context/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── PublicOnlyRoute.jsx
│   │   │   ├── RoleRoute.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── ConfirmInline.jsx
│   │   │   ├── Message.jsx
│   │   │   └── Loading.jsx
│   │   ├── pages/
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── RequestsPage.jsx
│   │   │   ├── RequestNewPage.jsx
│   │   │   ├── RequestDetailPage.jsx
│   │   │   ├── NotAllowedPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── utils/validators.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   ├── .gitignore
│   └── package.json
├── postman/
│   └── MERN-FSD-Request-Workflow.postman_collection.json
└── README.md
```

## 3. Prerequisites

- Node.js 22 LTS (tested locally on Node `v24.16.0`)
- MongoDB Atlas cluster with database `mern_fsd_request_workflow`

## 4. Installation & Local Development

### Backend (`server/`)

```bash
cd 05-MERN-REQUEST-WORKFLOW-EXERCISE/server
npm install
cp .env.example .env
# Edit .env with your MongoDB Atlas URI, JWT_SECRET, and ADMIN_* variables
npm run admin:create
# Remove ADMIN_PASSWORD from .env after the ADMIN is created
npm start
```

Backend runs on `http://localhost:5000`. Health check: `GET http://localhost:5000/health`.

### Frontend (`client/`)

```bash
cd 05-MERN-REQUEST-WORKFLOW-EXERCISE/client
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` to `http://localhost:5000`.

## 5. Environment Configuration (`server/.env.example`)

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | Express server port |
| `MONGO_URI` | `mongodb+srv://.../mern_fsd_request_workflow?...` | MongoDB Atlas connection string |
| `NODE_ENV` | `development` / `production` | Enables `secure` cookie flag in production |
| `JWT_SECRET` | strong random string | Signs JWT containing only `{ id }` |
| `JWT_EXPIRES_IN` | `1d` | JWT expiry duration |
| `ADMIN_NAME` | `Workflow Admin` | Initial admin name (used by `createAdmin.js`) |
| `ADMIN_EMAIL` | `admin@example.com` | Initial admin email |
| `ADMIN_PASSWORD` | strong password | Remove after admin creation |
| `ADMIN_AGE` | `30` | Initial admin age (integer ≥ 18) |

Never commit `.env` files, credentials, `node_modules/`, or `dist/`.

## 6. API Endpoints

### Auth

| Method | Endpoint | Access |
|---|---|---|
| GET | `/health` | Public |
| POST | `/api/auth/register` | Public (always assigns `USER`) |
| POST | `/api/auth/login` | Public (sets HttpOnly `token` cookie) |
| POST | `/api/auth/logout` | Logged-in (clears `token` cookie) |
| GET | `/api/auth/me` | Logged-in |

### Requests (`/my` defined before `/:id`)

| Method | Endpoint | Access | Key Rule |
|---|---|---|---|
| POST | `/api/requests` | `USER` | Creates `DRAFT` (`201 Draft created successfully`) |
| GET | `/api/requests/my` | `USER` | Lists owner's non-deleted requests (`count`, `data`) |
| GET | `/api/requests` | `ADMIN` | Lists non-deleted requests excluding `DRAFT` (`count`, `data`) |
| GET | `/api/requests/:id` | Owner or `ADMIN` | `ADMIN` opening `DRAFT` gets `404 Request not found` |
| PATCH | `/api/requests/:id` | Owner (`USER`) | `DRAFT` only; whitelist `loanType`, `amount`, `tenureMonths`, `purpose` |
| PATCH | `/api/requests/:id/submit` | Owner (`USER`) | `DRAFT` → `PENDING`, sets `submittedAt` |
| DELETE | `/api/requests/:id` | Owner (`USER`) | Soft-delete `DRAFT` (`isDeleted = true`, `deletedAt`) |
| PATCH | `/api/requests/:id/cancel` | Owner (`USER`) | `PENDING` → `CANCELLED` |
| PATCH | `/api/requests/:id/status` | `ADMIN` | `PENDING` → `APPROVED` or `REJECTED` (remarks required on reject) |

All success responses return `{ success: true, message, data }` (lists also include `count`). Errors return `{ success: false, message, errors? }`.

## 7. Workflow & Status Badges

- **DRAFT** (Blue) → edit, submit (`PENDING`), or soft-discard
- **PENDING** (Amber) → owner can cancel (`CANCELLED`); ADMIN can approve (`APPROVED`) or reject (`REJECTED`)
- **APPROVED** (Green), **REJECTED** (Red), **CANCELLED** (Grey) → read-only final states

Invalid transitions return `409` with the exact required message.

## 8. Testing

### Automated Backend Tests

```bash
cd 05-MERN-REQUEST-WORKFLOW-EXERCISE/server
npm test
```

Tests cover JWT payload (`id` only), cookie flags, User/Request schema validation, password hiding, auth middleware, RBAC, ownership, draft privacy, edit whitelist, soft delete, malformed IDs, and all lifecycle state transitions.

### Postman Collection (30 API Cases)

Import `postman/MERN-FSD-Request-Workflow.postman_collection.json` and set `baseUrl` and `adminPassword`.

### Browser Test Checklist (28 Cases)

All browser tests require a live MongoDB Atlas backend and browser session; none are fabricated as passed.

| # | Test Case | Status |
|---|---|---|
| 1 | Register valid USER account | NOT TESTED |
| 2 | Register validation errors (empty/email/password/age) | NOT TESTED |
| 3 | Login USER and verify HttpOnly cookie in DevTools | NOT TESTED |
| 4 | Login errors (empty, unknown email, wrong password) | NOT TESTED |
| 5 | Dashboard displays actual user fields and Customer heading | NOT TESTED |
| 6 | Refresh `/dashboard` restores session via `/api/auth/me` | NOT TESTED |
| 7 | Logged-in USER opening `/login` or `/register` redirects to `/dashboard` | NOT TESTED |
| 8 | New request validation (amount range, decimal tenure, short purpose) | NOT TESTED |
| 9 | Create draft navigates to detail with `Draft saved. Submit it when you are ready.` | NOT TESTED |
| 10 | USER requests list shows DRAFT and all 6 filter chips | NOT TESTED |
| 11 | Edit draft inline sends only 4 fields and re-fetches | NOT TESTED |
| 12 | Submit draft shows inline confirmation `After submitting you cannot edit` | NOT TESTED |
| 13 | Submitted request becomes read-only for edit/submit/discard | NOT TESTED |
| 14 | Discard draft navigates to `/requests` with `Draft discarded.` | NOT TESTED |
| 15 | Cancel PENDING request with inline confirmation | NOT TESTED |
| 16 | Separate ADMIN login session in another browser profile | NOT TESTED |
| 17 | ADMIN dashboard shows `Admin Dashboard` heading | NOT TESTED |
| 18 | ADMIN opening `/requests/new` sees `NotAllowedPage` | NOT TESTED |
| 19 | ADMIN requests list excludes DRAFT and DRAFT filter chip | NOT TESTED |
| 20 | ADMIN opening DRAFT URL directly shows `Request not found` | NOT TESTED |
| 21 | ADMIN reject without remarks shows validation error | NOT TESTED |
| 22 | ADMIN reject with remarks sets `REJECTED`, `reviewedBy`, `reviewedAt` | NOT TESTED |
| 23 | ADMIN approve PENDING request with inline confirmation | NOT TESTED |
| 24 | Stale screen `409` displays exact message and re-fetches request | NOT TESTED |
| 25 | Delete cookie and trigger protected request redirects to `/login` (401) | NOT TESTED |
| 26 | Offline login/action shows `Cannot reach the server. Please try again.` | NOT TESTED |
| 27 | Double-click submit/action sends only one network request | NOT TESTED |
| 28 | Logout + browser Back button + Vercel production refresh & cookie check | NOT TESTED |

## 9. Deployment

### Render (`server/`)

- Root Directory: `05-MERN-REQUEST-WORKFLOW-EXERCISE/server`
- Build Command: `npm install`
- Start Command: `npm start`
- Env vars: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `NODE_ENV=production`

### Vercel (`client/`)

- Root Directory: `05-MERN-REQUEST-WORKFLOW-EXERCISE/client`
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Update `client/vercel.json` placeholder `https://YOUR-RENDER-SERVICE.onrender.com` with your real Render URL (no trailing slash). API rewrite `/api/:path*` is placed before SPA fallback `/(.*)`.

## 10. MongoDB Compass Verification Checklist

Database: `mern_fsd_request_workflow` | Collections: `users`, `requests`

- New draft: `status: "DRAFT"`, `isDeleted: false`, `submittedAt: null`
- Submitted request: `status: "PENDING"`, `submittedAt` populated
- Decided request: `status: "APPROVED" | "REJECTED"`, `reviewedBy` ObjectId, `reviewedAt` populated, `remarks` saved
- Cancelled request: document remains with `status: "CANCELLED"` and `reviewedBy: null`
- Discarded draft: document remains with `isDeleted: true` and `deletedAt` populated
- Exactly one `ADMIN` document in `users`
- All passwords stored as bcrypt hashes (never plaintext)

## 11. Troubleshooting

- **`JWT_SECRET is required` / `MONGO_URI is required`**: Copy `server/.env.example` to `server/.env` and fill in values.
- **`401` on protected calls**: Log in again; cookies are HttpOnly and `sameSite: "strict"`.
- **Cross-origin cookie issues in production**: Always proxy `/api/*` via `client/vercel.json` instead of calling Render directly from the browser.
- **Invalid request id**: Use a valid 24-character MongoDB ObjectId.
