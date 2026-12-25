# MERN-FSD

T.I.M.E MERN Full Stack Development (FSD) college exercises organized in a single monorepo-style parent repository. Each exercise lives in its own folder with independent frontend and backend applications.

## Exercises Overview

| # | Folder | Topic | Status |
|---|---|---|---|
| 01 | [`Exercise-01-User-Management/`](./Exercise-01-User-Management/) | Full Stack User Management System (CRUD, bcryptjs, Mongoose validation, Postman 26 tests) | Completed |
| 02 | [`Exercise-02/`](./Exercise-02/) | T.I.M.E MERN FSD Exercise 02 | Planned |
| 03 | [`Exercise-03/`](./Exercise-03/) | T.I.M.E MERN FSD Exercise 03 | Planned |
| 04 | [`Exercise-04/`](./Exercise-04/) | T.I.M.E MERN FSD Exercise 04 | Planned |
| 05 | [`Exercise-05/`](./Exercise-05/) | T.I.M.E MERN FSD Exercise 05 | Planned |

## Repository Structure

```text
MERN-FSD/
├── Exercise-01-User-Management/
│   ├── backend/          # Node.js + Express + MongoDB (Mongoose) REST API
│   ├── frontend/         # React + Vite + Tailwind CSS Admin Dashboard
│   ├── postman/          # Postman v2.1 collection (26 test cases)
│   └── README.md
├── Exercise-02/
│   └── README.md
├── Exercise-03/
│   └── README.md
├── Exercise-04/
│   └── README.md
├── Exercise-05/
│   └── README.md
├── .gitignore
└── README.md
```

## Quick Start — Exercise 01

Each exercise maintains separate `frontend/` and `backend/` dependencies and environment configurations.

```powershell
# Backend
cd Exercise-01-User-Management\backend
npm install
Copy-Item .env.example .env   # Configure MONGO_URI
npm run dev

# Frontend (separate terminal)
cd Exercise-01-User-Management\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

See [`Exercise-01-User-Management/README.md`](./Exercise-01-User-Management/README.md) for full documentation, API contracts, and Postman instructions.

## Repository Conventions

- Single Git repository at the root (`MERN-FSD/`). Do not initialize nested Git repositories inside exercise folders.
- Never commit `node_modules/`, `dist/`, `build/`, real `.env` files, or credentials.
- Commit `.env.example` templates and `package-lock.json` files for reproducible setups.
