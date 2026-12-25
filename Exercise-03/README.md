# Bank Loan Request Management System

**T.I.M.E — MERN Full Stack Development, Exercise 03**
Trainer: Shankar

## Overview

A backend API for users to create and manage bank loan requests and for administrators to review them. The original assignment PDF was not present in the workspace or its parent folder when this project was implemented. This implementation follows the requirements pasted with the task; exact PDF compliance could not be verified.

## Learning objectives

- Build REST endpoints with Express and Mongoose.
- Reuse cookie based JWT authentication and role authorization.
- Model a one to many relationship with MongoDB references and Mongoose `populate`.
- Enforce ownership, validation, and a locked request lifecycle.
- Protect credentials and validate API behavior with Node's test runner and Postman.

## Features and stack

Node.js 18+, Express 4, MongoDB, Mongoose 8, bcryptjs, jsonwebtoken, cookie-parser, dotenv, CommonJS, Node built-in test runner, and Postman.

- HTTP-only, `sameSite=strict` JWT cookie; `secure` is enabled in production.
- USER registration and login, logout, and current-user endpoint.
- Loan creation, owner-only reads/edits/cancellation, and ADMIN review.
- ADMIN-only user listing, user detail, user request list, and user deletion with request cascade.
- Password hashes excluded from queries by default and removed during document serialization.
- There is no request DELETE route; it returns the standard 404 response.

## Architecture and folders

```text
config/       MongoDB connection
controller/   HTTP request handling and response messages
middleware/   Cookie JWT authentication, role access, errors
model/        User and Request Mongoose schemas
routes/       Authentication, user, and request routes
scripts/      Initial administrator creation
service/      Database operations and request population
tests/        Model and HTTP behavior tests
postman/      Assignment collection and scenario checks
utils/        JWT generation and cookie configuration
index.js      Express app and database-gated startup
```

The app parses JSON, then cookies, mounts `/api/auth`, `/api/users`, and `/api/requests`, and finally applies the 404 and error handlers. `GET /health` is public. The server only listens after MongoDB connects.

## Database model and relationship

One User can own many Request documents. Each Request stores a `user` ObjectId with `ref: 'User'`; reviewer decisions store an optional `reviewedBy` ObjectId reference to User. User details are not embedded in request documents. This referencing model keeps user data in one place and allows a request to return selected user details through population.

Request reads populate `user` with `name email role` and `reviewedBy` with `name email`. These values are populated response objects; MongoDB retains ObjectId references. User queries do not select passwords, and serialization removes a password if present.

### Request lifecycle

```mermaid
stateDiagram-v2
  [*] --> PENDING: USER creates
  PENDING --> APPROVED: ADMIN approves
  PENDING --> REJECTED: ADMIN rejects with remarks
  PENDING --> CANCELLED: owner cancels
  PENDING --> PENDING: owner edits
  APPROVED --> [*]
  REJECTED --> [*]
  CANCELLED --> [*]
```

Only PENDING requests can be edited, cancelled, approved, or rejected. APPROVED, REJECTED, and CANCELLED are final. An attempt to change a final state returns `409` with `Request is already <STATUS> and cannot be changed`.

## API endpoints

| Method | Endpoint | Access | Success |
|---|---|---|---|
| GET | `/health` | Public | 200, `Server is running` |
| POST | `/api/auth/register` | Public; creates USER | 201, `User registered successfully` |
| POST | `/api/auth/login` | Public | 200, `Login successful`; sets HTTP-only cookie |
| POST | `/api/auth/logout` | Logged in | 200, `Logout successful` |
| GET | `/api/auth/me` | Logged in | 200, `Current user fetched successfully` |
| POST | `/api/requests` | USER | 201, `Request created successfully` |
| GET | `/api/requests/my` | USER | 200, `Requests fetched successfully`, count and list |
| GET | `/api/requests` | ADMIN | 200, all populated requests and count |
| GET | `/api/requests/:id` | Owner or ADMIN | 200, populated request |
| PATCH | `/api/requests/:id` | Owner USER | 200, editable loan fields only |
| PATCH | `/api/requests/:id/cancel` | Owner USER | 200, request retained as CANCELLED |
| PATCH | `/api/requests/:id/status` | ADMIN | 200, decision and reviewer details |
| GET | `/api/users` | ADMIN | 200, password-free users |
| GET | `/api/users/:id` | ADMIN | 200, password-free user |
| GET | `/api/users/:id/requests` | ADMIN | 200, populated list and count |
| DELETE | `/api/users/:id` | ADMIN, USER target only | 200, cascade count |
| DELETE | `/api/requests/:id` | No route | 404, `Route not found` |

All API responses use `{ "success": boolean, "message": string }`; validation errors also include an `errors` array. Invalid IDs return 400; missing users/requests return 404; ownership and role failures return 403; locked lifecycle actions return 409; unexpected production errors return a generic 500 without stack traces.

## Access control

| Operation | USER | ADMIN |
|---|---:|---:|
| Create and list own requests | Yes | No |
| Read a request | Own only | Any |
| Edit or cancel a request | Own PENDING only | No |
| List all requests and decide | No | Yes, PENDING only |
| Manage users | No | Yes |
| Delete a user | No | USER accounts only; ADMIN account is protected |

On creation, owner and lifecycle fields come from the authenticated user/server. The request accepts only `loanType`, `amount`, `tenureMonths`, and `purpose` for an edit. An ADMIN cannot edit or cancel a request.

## Validation rules

**User:** name required; email required, valid, normalized, unique; password at least 8 characters with uppercase, lowercase, and special character; age at least 18; role USER or ADMIN, default USER. Passwords are hashed with bcryptjs.

**Request:** loan type HOME, PERSONAL, EDUCATION, or VEHICLE; amount 10,000–10,000,000; whole tenure 6–360 months; trimmed purpose 10–200 characters; remarks up to 300 characters and required on rejection. Status defaults to PENDING and is server controlled. `reviewedBy` and `reviewedAt` are empty until an administrator decides.

## Installation and running

1. Install Node.js 18+ and start a local MongoDB service (or use a dedicated MongoDB URI).
2. From this folder run `npm install`.
3. Copy `.env.example` to `.env`. Set a new random `JWT_SECRET` and the dedicated `mern_fsd_bank_requests` database URI. Use a strong local admin password.
4. Create the initial admin with `npm run admin:create`. On successful first creation, the script removes `ADMIN_PASSWORD` from `.env`.
5. Start the API using `npm start` (or `npm run dev`). The API listens on port 5000 by default.

Do not point this exercise at the Exercise 01 or Exercise 02 database. `.env` and `node_modules` are ignored by Git.

## Postman

Import `postman/MERN-FSD-Bank-Requests.postman_collection.json`. Run requests in order. It keeps separate `adminToken`, `userAToken`, and `userBToken` collection variables and uses explicit `Cookie` headers so logging in as one account does not replace another account's session. Create the administrator locally first; set the collection's `adminEmail` and `adminPassword` variables. The collection has 42 assignment case groups and separate setup/verification requests. Some cases are destructive to their own test users; use only the dedicated exercise database and run the collection against a fresh test setup.

## Tests and verification

Run `npm test` and `npm run check`. Tests cover Mongoose validation and references without a live database, password serialization, request creation security, owner and ADMIN restrictions, editing, cancellation, approval, mandatory rejection remarks, locked lifecycle behavior, the health route, unknown routes, and the absent request DELETE route. They do not establish that database-backed authentication, transactions, or every API integration scenario works.

The Postman collection has not been run here. Full API and cookie integration checks require MongoDB and a locally created admin account.

### MongoDB Compass checklist

Connect to the URI from `.env` and open `mern_fsd_bank_requests`. Confirm `users` and `requests` collections. Inspect a request and verify `user` is an ObjectId, not an embedded user, and initial requests have `status: PENDING`, `reviewedBy: null`, and `reviewedAt: null`. Approve and reject sample requests and inspect reviewer ObjectId and decision time. Cancel a pending request and confirm its document remains. Delete a disposable USER through the API and verify their request documents are removed while other users' requests remain. Check admin role and confirm password is a bcrypt hash, never plaintext. These Compass checks require manual execution and are not reported as completed by this implementation.

## Common issues

- **MongoDB connection refused:** start MongoDB and check `MONGO_URI`; use the exercise-specific database.
- **JWT secret required:** set a nonempty `JWT_SECRET` in `.env`.
- **Admin login fails:** create the admin with `npm run admin:create` and verify its email.
- **Email already exists:** use a fresh email or remove only disposable test records from this exercise database.
- **401 on protected routes:** log in and send the `token` cookie; the cookie is HTTP-only in a browser.
- **Transactions unsupported:** user deletion detects standalone MongoDB transaction errors and uses a request snapshot with rollback restoration if user deletion fails. Replica set deployments use a transaction.
