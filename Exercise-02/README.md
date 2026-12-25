# 02-MERN-JWT-AUTH-EXERCISE

Standalone Express and MongoDB backend for T.I.M.E MERN FSD Exercise 02. It uses JWTs held in HTTP-only cookies, bcrypt password hashing, and database-backed role checks. The supplied assignment PDF (`MERN-FSD_02_JWT_Auth_Problem_Statement.pdf`) was not present in the workspace or parent folder; this implementation follows the pasted brief. The PDF-specific contract and the claimed 41 original Postman assertions could not be independently checked.

## Implementation checklist

- [x] CommonJS Express app, Mongo connection before listen, health route and error handling
- [x] User schema validation, hidden and hashed passwords, timestamps and password comparison
- [x] Register, login, logout and current-user routes
- [x] Cookie-only JWT authentication, fresh user lookup and ownership/admin authorization
- [x] Admin-only user listing/deletion and own-profile/admin read/update
- [x] Idempotent initial admin script
- [x] Environment example, ignore rules and setup/API documentation
- [ ] Run database-backed API checks and all Postman scenarios (requires MongoDB and prepared test accounts)
- [ ] Compare exact contract with assignment PDF (PDF unavailable)

## Features

- Password policy: at least 8 characters, including uppercase, lowercase and a special character.
- Registration always assigns `USER`, regardless of submitted role.
- Passwords are bcrypt hashed in the model save hook; normal queries and serialized users hide them.
- JWT payload has only the `sub` user identifier. Role authorization reads the current database user on every request.
- Cookie name `token`, HTTP-only, SameSite strict, secure in production, with max age matching `JWT_EXPIRES_IN`.
- Central handling for validation, duplicate key, cast, JWT and unexpected errors.

## Technology and prerequisites

Node.js 18+, npm, and MongoDB 6+ (local or hosted). The project uses Express 4, Mongoose 8, bcryptjs, jsonwebtoken, cookie-parser, and dotenv.

## Setup

From `Exercise-02/`:

```powershell
npm install
Copy-Item .env.example .env
```

Set `MONGO_URI` to a database you can access and replace `JWT_SECRET` with a long random value. Keep `.env` private. `JWT_EXPIRES_IN` accepts values such as `1d`, `12h`, or `30m`; it defaults to one day. `PORT` defaults to 5000. `NODE_ENV=production` enables the cookie `secure` flag, so production must use HTTPS.

Start MongoDB, then run:

```powershell
npm start
```

The server does not listen until MongoDB connects. `GET /health` returns `{"status":"OK","message":"Server is running"}`.

## Create the initial administrator

Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_AGE` in `.env`, then run:

```powershell
npm run admin:create
```

The script does nothing if an ADMIN already exists and disconnects from MongoDB when finished. After successful creation, remove `ADMIN_PASSWORD` from the real `.env`. The password must follow the normal schema rules.

## API

All bodies are JSON. Authenticated calls must send the `token` cookie.

| Method and path | Access | Result |
| --- | --- | --- |
| `POST /api/auth/register` | Public | 201; `{ name, email, password, age }`; creates USER only |
| `POST /api/auth/login` | Public | 200 and sets HTTP-only cookie; body contains user only |
| `POST /api/auth/logout` | Authenticated | 200; clears the token cookie |
| `GET /api/auth/me` | Authenticated | 200; current user |
| `GET /api/users` | ADMIN | 200; user list |
| `GET /api/users/:id` | Own profile or ADMIN | 200; user |
| `PATCH /api/users/:id` | Own profile or ADMIN | 200; supplied fields only; only ADMIN may set role |
| `DELETE /api/users/:id` | ADMIN | 200; deleted user |

There is intentionally no `POST /api/users` endpoint. Invalid IDs return 400, missing users 404, duplicate emails 409, validation failures 400 with an `errors` array, and denied authorization 403.

## Authentication and cookie security

The signed token contains only a subject user ID and expiration. The server reads it only from the HTTP-only cookie, verifies it, then loads the user from MongoDB. Deleted users therefore lose access, and role changes take effect immediately. Logout clears the cookie with the same options used when setting it. It does not revoke a copied token before that token expires; the requested cookie-based design has no server-side revocation store.

## Postman

Import `postman/MERN-FSD-JWT-Auth.postman_collection.json`. Set `baseUrl` (default `http://localhost:5000`), and configure valid `userEmail`, `userPassword`, `adminEmail`, `adminPassword`, `otherUserId`, and `userId` values for the account-dependent scenarios. Run requests in order; keep user and admin sessions in separate Postman cookie jars/environments, or login again as each role before the relevant group. The collection documents the 41 requested scenario names and has status/message assertions where execution is deterministic. Database mutations and the admin-script-twice scenario need a disposable database and manual preparation; they are not represented as passed until run.

Automated local checks:

```powershell
npm test
```

## Common issues

- **Missing `JWT_SECRET` or `MONGO_URI`:** add them to `.env`; startup intentionally refuses to continue.
- **Mongo connection refused:** start MongoDB or correct the URI, network access and credentials.
- **Duplicate email:** use a new email for registration or update.
- **Cookie absent in production:** use HTTPS; browsers do not send secure cookies over plain HTTP.
- **401 after logout:** log in again to receive a fresh cookie.
