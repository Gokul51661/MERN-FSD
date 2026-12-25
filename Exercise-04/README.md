# Exercise 04 — Frontend Authentication Workflow with React

**T.I.M.E — MERN Full Stack Development, Exercise 04**

> **PDF Verification Notice:** `MERN-FSD_04_Frontend_Auth_Problem_Statement.pdf` was not present in the repository root or parent `T.I.M.E` folder during implementation. This project was built from the Exercise 04 master specification and verified against the actual `Exercise-03/` backend source code. Exact PDF compliance verification remains pending until the PDF is provided.

## 1. Project Overview

A responsive React frontend implementing cookie-based JWT authentication against the existing `Exercise-03` Express/MongoDB backend hosted on Render.

The frontend uses a same-origin `/api` proxy (Vite dev server locally, Vercel rewrites in production) so HTTP-only JWT cookies are sent automatically by the browser without ever storing tokens in `localStorage`, `sessionStorage`, or JavaScript-accessible cookies.

## 2. Technologies

- **React 19**
- **Vite 6**
- **JavaScript (ES Modules)**
- **Axios `1.21.1`** (exact version pinned)
- **React Router 7** (`react-router` imports)
- **React Context API**
- **Plain CSS** (responsive, no UI framework)
- **Vercel** (SPA hosting + `/api` reverse proxy rewrites)
- **Exercise-03 Express Backend** (hosted on Render)

## 3. Folder Structure

```text
Exercise-04/
├── public/
├── src/
│   ├── api/
│   │   ├── axiosClient.js
│   │   └── authApi.js
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── components/
│   │   ├── ProtectedRoute.jsx
│   │   └── PublicOnlyRoute.jsx
│   ├── pages/
│   │   ├── RegisterPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── utils/
│   │   └── validators.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── vercel.json
├── .gitignore
└── README.md
```

## 4. Installation

Use Node.js 22 LTS where available.

```bash
cd Exercise-04
npm install
```

Exact Axios installation used:

```bash
npm install --save-exact axios@1.21.1
```

## 5. Local Development

Start the Vite development server:

```bash
npm run dev
```

Restart the Vite server whenever you change `vite.config.js`.

## 6. Backend URL Configuration

Both `vite.config.js` and `vercel.json` are configured to proxy `/api` requests to the Exercise-03 Render backend URL (with **no trailing slash**):

```text
https://mern-fsd-34qe.onrender.com
```

Configured locations:

1. `vite.config.js` (`BACKEND_URL`)
2. `vercel.json` (`rewrites[0].destination` → `https://mern-fsd-34qe.onrender.com/api/:path*`)

## 7. Axios Client and Proxy

`src/api/axiosClient.js` creates one shared Axios instance:

- `baseURL: "/api"`
- `withCredentials: true`
- Relative API paths only (`/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout`)
- No direct Render calls from React pages

### Why Vercel / Vite proxy is needed and why browser calls use `/api`

The Exercise-03 backend sets the `token` cookie with:

- `httpOnly: true`
- `sameSite: "strict"`
- `secure: true` (in production when `NODE_ENV === "production"`)

Because of `sameSite: "strict"`, a cross-origin request directly from `https://<your-app>.vercel.app` to `https://<your-backend>.onrender.com` would not behave as a same-site request for cookie storage and transmission. Proxying `/api/*` through the frontend origin (`vite.config.js` in dev, `vercel.json` rewrites in production) keeps all browser API calls same-origin.

## 8. Authentication Workflow

1. **Register (`/register`)**: Validates `name`, `email`, `password`, and `age` (integer, ≥ 18) client-side before sending `POST /api/auth/register`. No role field is sent; the backend assigns `USER`. On `201`, shows `Registration successful. Please log in.` and navigates to `/login` without logging the user in.
2. **Login (`/login`)**: Validates `email` and `password` before sending `POST /api/auth/login`. On `200`, saves the returned `user` object in React memory, sets status to `authenticated`, and navigates to `/dashboard`.
3. **Dashboard (`/dashboard`)**: Displays `user.name`, `user.email`, `user.age`, and `user.role` with a role-based heading (`Customer Dashboard` for `USER`, `Admin Dashboard` for `ADMIN`). Provides **Reload Profile** (`GET /api/auth/me`) and **Logout** (`POST /api/auth/logout`).
4. **Logout**: Always clears frontend auth state (`user = null`, `status = "guest"`) and redirects to `/login`, even if `POST /api/auth/logout` fails or returns `401`.

## 9. Session Restoration

### Why React cannot read HTTP-only cookies

HTTP-only cookies are intentionally hidden from JavaScript (`document.cookie`) to protect the JWT from XSS attacks.

### How `/api/auth/me` restores sessions

On app startup and page refresh, `AuthContext`:

1. Sets `status` to `"loading"` and renders `Checking session...`.
2. Calls `GET /api/auth/me` with `skipAuthRedirect: true`.
3. On `200`, stores the returned `user` object and sets `status` to `"authenticated"`.
4. On `401`, clears `user`, sets `status` to `"guest"`, and shows no error.

No redirects happen until the initial session check finishes.

### 401 Interceptor Rules

The Axios response interceptor ignores expected `401` responses from:

- `/auth/login`
- `/auth/register`
- `/auth/logout`
- Initial `/auth/me` session restoration (`skipAuthRedirect: true`)

For later protected API `401` responses (e.g., clicking **Reload Profile** after cookie deletion/expiry):

1. Clears `user` and sets `status` to `"guest"`.
2. Navigates to `/login` with `replace`.
3. Displays `Session expired. Please log in again.`.
4. Prevents duplicate redirects and redirect loops.

## 10. Context API and Protected Routes

- **Why Context API is used**: Authentication state (`user`, `status`, `login`, `logout`, `register`, `restoreSession`) is shared across the header, route guards, login, register, and dashboard without prop drilling.
- **Why `ProtectedRoute` is required**: Unauthenticated users must not view `/dashboard`, and auth checks must wait while `status === "loading"` before redirecting.

| URL | Behavior |
|---|---|
| `/` | Guest → `/login`; Authenticated → `/dashboard` |
| `/register` | Guest only (`PublicOnlyRoute`) |
| `/login` | Guest only (`PublicOnlyRoute`) |
| `/dashboard` | Authenticated only (`ProtectedRoute`) |
| `*` | `NotFoundPage` with link to `/` |

## 11. HTTP-Only Cookie Security

- No JWT in `localStorage`
- No JWT in `sessionStorage`
- No `document.cookie` access
- No manual `Authorization` headers
- No JWT decoding in React
- Only the non-sensitive `user` profile object lives in React memory

## 12. Verified Exercise-03 API Contract

| Method | Endpoint | Success | Errors |
|---|---|---|---|
| GET | `/health` | `200` `{ success, status, message }` | — |
| POST | `/api/auth/register` | `201` `{ success, message, user }` | `400` validation (`errors[]`), `409` duplicate email |
| POST | `/api/auth/login` | `200` `{ success, message, user }` + `token` cookie | `400` missing fields, `404` user not found, `401` incorrect password |
| GET | `/api/auth/me` | `200` `{ success, message, user }` | `401` missing/invalid/expired token or deleted user |
| POST | `/api/auth/logout` | `200` `{ success, message }` (clears cookie) | `401` if unauthenticated |

User object fields returned by Exercise-03: `_id`, `name`, `email`, `age`, `role` (`USER` or `ADMIN`), `createdAt`, `updatedAt`. `password` is excluded by schema `select: false` and `toJSON` transform.

## 13. Vercel Deployment

| Setting | Value |
|---|---|
| Repository | `https://github.com/Gokul51661/MERN-FSD.git` |
| Root Directory | `Exercise-04` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variables | None |

`vercel.json` places the `/api/:path*` rewrite **before** the `/(.*)` SPA fallback rewrite so API requests are proxied instead of returning `index.html`.

Steps:

1. Confirm `https://mern-fsd-34qe.onrender.com` is configured in `vite.config.js` and `vercel.json` with no trailing slash.
2. Commit and push `Exercise-04/` to GitHub.
3. Import the `MERN-FSD` repo in Vercel and set **Root Directory** to `Exercise-04`.
4. Deploy and verify refreshing `/dashboard` and `/login`, plus same-origin cookie behavior in browser DevTools.

## 14. Browser Testing Checklist (30 Cases)

| # | Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 1 | Open `/register` as guest | Registration form renders | Requires live browser & backend | NOT TESTED |
| 2 | Submit empty registration form | Field errors for Name, Email, Password, Age; no API call | Requires live browser | NOT TESTED |
| 3 | Test invalid emails | Email validation error shown; no API call | Requires live browser | NOT TESTED |
| 4 | Test weak passwords | Password complexity error shown; no API call | Requires live browser | NOT TESTED |
| 5 | Test age 17, empty age, decimal age | Age validation errors shown; no API call | Requires live browser | NOT TESTED |
| 6 | Complete valid registration | 201, redirected to `/login` with `Registration successful. Please log in.` | Requires live backend | NOT TESTED |
| 7 | Register with duplicate email | 409, displays `Email already exists` | Requires live backend | NOT TESTED |
| 8 | Submit empty login form | Field errors for Email and Password; no API call | Requires live browser | NOT TESTED |
| 9 | Login with unknown email | 404, displays `User not found with this email` | Requires live backend | NOT TESTED |
| 10 | Login with incorrect password | 401, displays `Incorrect password` | Requires live backend | NOT TESTED |
| 11 | Valid login | 200, navigates to `/dashboard` | Requires live backend | NOT TESTED |
| 12 | Inspect cookie in DevTools | `token` cookie present with `HttpOnly`, `SameSite=Strict`, `Secure` (prod) | Requires live browser & backend | NOT TESTED |
| 13 | Verify login response body | Contains `user` object; no `token` or `password` | Requires live backend | NOT TESTED |
| 14 | Verify dashboard data and role heading | Shows actual Name, Email, Age, Role and `Customer Dashboard` | Requires live backend | NOT TESTED |
| 15 | Refresh `/dashboard` | Shows `Checking session...`, restores session via `/api/auth/me` | Requires live browser & backend | NOT TESTED |
| 16 | Open `/dashboard` in a new tab | Session restored automatically via cookie | Requires live browser & backend | NOT TESTED |
| 17 | Open `/login` and `/register` while authenticated | Redirected to `/dashboard` | Requires live browser & backend | NOT TESTED |
| 18 | Click Reload Profile | Calls `GET /api/auth/me` and refreshes user data | Requires live browser & backend | NOT TESTED |
| 19 | Delete cookie and reload profile | 401 intercepted, redirected to `/login` with `Session expired. Please log in again.` | Requires live browser & backend | NOT TESTED |
| 20 | Modify cookie and reload profile | 401 intercepted, redirected to `/login` with `Session expired. Please log in again.` | Requires live browser & backend | NOT TESTED |
| 21 | Logout | Calls `POST /api/auth/logout`, clears state, redirects to `/login` | Requires live browser & backend | NOT TESTED |
| 22 | Press browser Back after logout | Redirects back to `/login`, dashboard inaccessible | Requires live browser & backend | NOT TESTED |
| 23 | Open `/dashboard` after logout | Redirected to `/login` | Requires live browser & backend | NOT TESTED |
| 24 | Delete cookie and click Logout | Backend returns 401; frontend still clears auth and redirects to `/login` | Requires live browser & backend | NOT TESTED |
| 25 | Login with ADMIN account from Exercise-03 | Displays `Admin Dashboard` heading and `ADMIN` role | Requires live backend | NOT TESTED |
| 26 | Open unknown route `/abc` | Renders `NotFoundPage` with link to `/` | Requires live browser | NOT TESTED |
| 27 | Set browser offline and submit login | Displays `Cannot reach the server. Please try again.` | Requires live browser | NOT TESTED |
| 28 | Double-click submit | Button disabled with `Please wait...`; only one request sent | Requires live browser | NOT TESTED |
| 29 | Refresh `/dashboard` and `/login` on Vercel | SPA rewrite serves `index.html`; routes work without 404 | Pending Vercel deployment | NOT TESTED |
| 30 | Verify API requests use Vercel domain and inspect cookies | Requests go to `/api/*` on Vercel domain; cookie behavior verified | Pending Vercel deployment | NOT TESTED |

## 15. Troubleshooting

- **Backend URL misconfiguration:** Ensure `https://mern-fsd-34qe.onrender.com` is set in `vite.config.js` and `vercel.json` with no trailing slash and without duplicating `/api`.
- **Cannot reach the server:** Render free-tier instances may sleep; check `GET <backend-url>/health` directly to wake it.
- **401 on Reload Profile:** Expected if the `token` cookie expired, was deleted, or was tampered with.
- **Production cookie issues:** Confirm `NODE_ENV=production` on Render and that Vercel proxies `/api/*` without stripping `Set-Cookie` headers.
- **Vite proxy changes not taking effect:** Stop and restart `npm run dev`.

## 16. Links

- **GitHub Repository:** `https://github.com/Gokul51661/MERN-FSD.git`
- **Frontend Deployment URL:** `Pending Vercel deployment`
- **Backend Health URL:** `https://mern-fsd-34qe.onrender.com/health`
