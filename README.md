# ApplyTrack — Job Application & Interview Tracker

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application that replaces messy spreadsheets with a structured job search pipeline, interview round tracker, follow-up reminder system, and analytics dashboard.

---

## Problem Statement

Job seekers commonly track roles across scattered spreadsheets, browser bookmarks, and emails. It becomes easy to miss follow-up dates, forget interviewer details, or lose visibility into which channels and stages are actually converting. **ApplyTrack** centralizes the entire application lifecycle in one clean, authenticated workspace with real-time pipeline analytics.

---

## Core Features

- **Authentication & Profile Settings**
  - User registration and login with `bcryptjs` password hashing and JWT Bearer authentication.
  - Per-user data isolation enforced on every API query and mutation.
  - One-click **Demo Account** sign-in on the auth screen (`demo@applytrack.dev` / `Password123!`).
  - Editable profile settings (`name`, `targetRole`, and `weeklyGoal`).
- **Job Application Pipeline (CRUD)**
  - Create, view, edit, and delete applications with company, role, location, work mode (`Remote` / `Hybrid` / `Onsite`), source, priority, salary range + currency, applied date, follow-up date, contact details, job URL, tags, and notes.
  - **Table View** and **Pipeline Board View** toggle with inline status updates.
  - Live debounced **search**, multi-facet **filters** (`status`, `priority`, `workMode`), **sorting** (including MongoDB aggregation-backed priority ranking), and server-side **pagination**.
  - Automatic **Status History Timeline** recording every status transition with timestamps and optional notes (plus auto-setting `appliedDate` when leaving `Saved`).
- **Interview Round Tracking**
  - Add, edit, and remove interview rounds inside any application (`Recruiter Screen`, `Hiring Manager`, `Technical`, `System Design`, `Behavioral`, `Take-Home`, `Final Round`).
  - Track scheduled date/time, interviewer, meeting link, outcome (`Pending` / `Passed` / `Failed` / `Cancelled`), and round notes.
- **Analytics Dashboard (MongoDB Aggregations)**
  - Single `$facet` aggregation pipeline computing KPI summary cards (Total, Active Pipeline, Response Rate, Interview Rate, Offers), Weekly Goal progress, Pipeline by Status chart, Source Breakdown, Weekly Submission Trend, Upcoming Interviews, Follow-up Reminders (with overdue/today highlighting), and Recent Activity.
- **Safe CSV Export**
  - Download all applications as a spreadsheet-ready CSV with formula-injection neutralization (CWE-1236).
- **Validation & Centralized Error Handling**
  - Shared validation rules enforced on both client forms and backend API via **Zod** + **Mongoose** schema validation.
  - Centralized Express error middleware cleanly formatting `ZodError`, malformed JSON, Mongoose `ValidationError` / `CastError` / duplicate key `11000`, JWT errors, and `404` routes.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Database** | MongoDB, Mongoose 8 (`$facet`, `$unwind`, `$isoWeek`, compound & text indexes) |
| **Backend API** | Node.js (ESM), Express.js 4, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan` |
| **Frontend UI** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Recharts, Lucide Icons |
| **Testing & Dev** | Node.js built-in test runner (`node:test`), Supertest, `mongodb-memory-server`, Docker Compose (optional local MongoDB 7) |

---

## Application Architecture

```text
applytrack/
├── server/                       # Layered Express + Mongoose REST API
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js            # Zod-validated environment configuration
│   │   │   └── db.js             # MongoDB connection + optional in-memory dev mode
│   │   ├── models/
│   │   │   ├── User.js           # User schema (excludes passwordHash by default)
│   │   │   └── Application.js    # Application + embedded interviews & statusHistory
│   │   ├── validators/           # Zod schemas for params, query, and body
│   │   ├── middleware/           # JWT auth, request validator, rate limiters, error handler
│   │   ├── services/             # Business logic, aggregations, CSV escaping
│   │   ├── controllers/          # Thin HTTP request/response handlers
│   │   ├── routes/               # Express routers (/api/health, /api/auth, /api/applications)
│   │   ├── scripts/seed.js       # Idempotent demo user + 12 realistic applications
│   │   ├── app.js                # Express app factory (testable without listening)
│   │   ├── index.js              # Production/local server entrypoint + graceful shutdown
│   │   └── dev-memory.js         # Zero-setup dev entrypoint using mongodb-memory-server
│   └── tests/api.test.js         # Supertest integration tests against in-memory MongoDB
├── client/                       # Modular React + Vite SPA
│   └── src/
│       ├── api/client.js         # Fetch wrapper with Bearer token & typed ApiClientError
│       ├── context/              # AuthContext & ToastContext
│       ├── utils/                # Constants, formatters, validation helpers + unit tests
│       ├── components/           # Layout, ApplicationModal, StatusBadge, ConfirmDialog, etc.
│       └── pages/                # Auth, Dashboard, Applications, ApplicationDetail, Settings
├── docs/
│   ├── screenshots/              # Application UI screenshots
│   └── CODE0_ACTIVITIES.md       # Honest execution worksheet for 5 Code0 activities
├── docker-compose.yml            # Optional MongoDB 7 container
└── package.json                  # Root workspace scripts
```

### API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Service & MongoDB connection status |
| `POST` | `/api/auth/register` | No | Create account and return JWT |
| `POST` | `/api/auth/login` | No | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Yes | Fetch current user profile |
| `PATCH` | `/api/auth/me` | Yes | Update `name`, `targetRole`, or `weeklyGoal` |
| `GET` | `/api/applications` | Yes | List with search, filters, sort, and pagination |
| `POST` | `/api/applications` | Yes | Create application |
| `GET` | `/api/applications/analytics/summary` | Yes | Dashboard `$facet` analytics aggregation |
| `GET` | `/api/applications/export/csv` | Yes | Export user applications as safe CSV |
| `GET` | `/api/applications/:id` | Yes | Get single application with interviews & history |
| `PATCH` | `/api/applications/:id` | Yes | Update application fields (validates salary range) |
| `PATCH` | `/api/applications/:id/status` | Yes | Update status and append history entry |
| `DELETE` | `/api/applications/:id` | Yes | Delete application |
| `POST` | `/api/applications/:id/interviews` | Yes | Add interview round |
| `PATCH` | `/api/applications/:id/interviews/:interviewId` | Yes | Update interview round |
| `DELETE` | `/api/applications/:id/interviews/:interviewId` | Yes | Remove interview round |

---

## Installation & Execution Instructions

### Prerequisites
- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB** (local service, Docker Compose, or MongoDB Atlas) — **optional** if using `dev:memory`

### 1. Install Dependencies

```bash
git clone <your-public-github-repo-url>
cd applytrack
npm install
npm run install:all
```

> **Note:** `mongodb-memory-server` downloads a MongoDB binary on first in-memory run and caches it in `~/.cache/mongodb-binaries` (outside the repository and outside OneDrive sync folders).

### 2. Configure Environment (for Real MongoDB)

Copy the example environment file:

```bash
cp server/.env.example server/.env
```

Update `MONGODB_URI` (local, Docker, or Atlas) and set a strong `JWT_SECRET` (required to be `>= 16` chars in production).

### 3. Run the Application

**Option A — Zero-Setup In-Memory Demo (No MongoDB server required)**
```bash
npm run dev:memory
```
Automatically starts an in-memory MongoDB instance, seeds the demo account with 12 realistic applications, and launches both API (`http://localhost:5000`) and React app (`http://localhost:5173`).

**Option B — With Docker Compose MongoDB**
```bash
docker compose up -d
npm run seed
npm run dev
```

**Option C — With Existing Local MongoDB or MongoDB Atlas**
```bash
# Ensure MONGODB_URI is set in server/.env
npm run seed
npm run dev
```

### Demo Credentials
- **Email:** `demo@applytrack.dev`
- **Password:** `Password123!`

### Production Build
```bash
npm run build
```

---

## Screenshots

Screenshots captured after live verification will be placed in `docs/screenshots/`:

*(To be linked once live browser verification completes.)*

---

## Testing & Known Limitations

### Running Tests

```bash
# Backend integration tests (node:test + Supertest + mongodb-memory-server)
npm test

# Frontend formatter & validation unit tests (node:test)
npm run test:client
```

### Verification Status (Recorded on Build Machine)

| Check | Status | Notes |
| --- | --- | --- |
| Client unit tests (`npm run test:client`) | ✅ Passed (4/4) | Salary formatting, URL guard, form validation, follow-up date helpers |
| Production build (`npm run build`) | ✅ Passed | Clean Vite build with `vendor` and `charts` chunk splitting, zero warnings |
| Server JS syntax checks (`node --check`) | ✅ Passed | All `server/src/**/*.js` and `server/tests/*.js` files verified |
| Express API middleware smoke test | ✅ Passed (6/6) | `/api/health` (503 when DB disconnected), 404 handler, 401 auth guard, malformed JSON (400), Zod validation errors (400), invalid JWT (401) |
| Full MongoDB integration suite (`npm test`) | ⏳ Requires MongoDB | Ready to run once local MongoDB, Docker Compose (`mongo:7`), Atlas URI, or the one-time `mongodb-memory-server` binary download completes (skipped in this environment because the 600 MB Windows binary download averaged ~230 KB/s and Docker Desktop was stopped) |

### Known Limitations
- **Email / Calendar Notifications:** Follow-up reminders and upcoming interviews are displayed inside the dashboard rather than sent via email or calendar invites.
- **No Drag-and-Drop on Pipeline Board:** Pipeline view uses explicit status dropdowns on each card for reliable keyboard and mobile accessibility rather than pointer-only drag-and-drop.
- **Server Timezone for Weekly Boundaries:** `getDashboardAnalytics` computes the start of the current week in the server's local timezone and groups trends using MongoDB `$isoWeek`.
- **In-Memory Mode Persistence:** `npm run dev:memory` resets data when the server restarts. Use Docker Compose, local MongoDB, or MongoDB Atlas for persistent storage.
- **Dependency Audit Advisories:** `npm audit` reports major-version-only advisories in transitive/framework dependencies (`mongoose` 9 and `zod` 4 are breaking major upgrades). Upgrades were deferred to preserve API compatibility during this assessment.
- **No Refresh Tokens / Password Reset:** Authentication uses a single signed JWT stored in `localStorage` without email verification or refresh token rotation.

---

## Code0 Usage Experience (Mandatory Requirement)

> **Important:** Per assessment integrity guidelines, do **not** publish placeholder or fabricated AI usage claims. Open this project in VS Code with the **`frigga.code0`** extension ([VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0)), run **3–5 real activities** from [`docs/CODE0_ACTIVITIES.md`](docs/CODE0_ACTIVITIES.md), independently verify Code0's outputs against the codebase, and replace the summary entries below with your actual findings and screenshots before submitting.

1. **Activity 1 — Backend Architecture & Request Lifecycle Trace:** *(Pending execution in VS Code Code0)*
2. **Activity 2 — Security & Input Validation Audit:** *(Pending execution in VS Code Code0)*
3. **Activity 3 — MongoDB Aggregation Pipeline Explanation & Edge-Case Check:** *(Pending execution in VS Code Code0)*
4. **Activity 4 — Frontend Validation & State Flow Check:** *(Pending execution in VS Code Code0)*
5. **Activity 5 — Unit/Integration Test Gap Analysis:** *(Pending execution in VS Code Code0)*
