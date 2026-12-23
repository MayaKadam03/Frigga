# Code0 Usage Documentation (Mandatory Assessment Activity Log)

> **Integrity Notice:** This file is intentionally structured as an **honest execution worksheet**. Do **not** submit fabricated Code0 outputs or pretend activities were run. Execute each activity below in VS Code with the installed **`frigga.code0` (v2.3.7)** extension, independently verify its response against the actual source files, and record your real results and screenshots here before publishing your repository.

---

## Quick Setup in VS Code

1. Open the project folder in VS Code:
   ```powershell
   code "C:\Users\suyash\OneDrive\Documents\Frigga_assesment\applytrack"
   ```
2. Open the **CodeZero** sidebar and confirm you are signed in with your Frigga account and connected to a model provider (e.g., OpenRouter free tier).
3. Index the `applytrack` repository in CodeZero's **Files** view (`+` → Add Repository) so the code graph and context retrieval can inspect both `server/` and `client/`.
4. Run 3–5 of the activities below, take screenshots of key responses (save in `docs/screenshots/code0-*.png`), and fill in the **Observed Output**, **Independent Verification**, and **Final Outcome** fields using your actual experience.

---

## Activity 1 — Backend Architecture & Request Lifecycle Trace
- **Goal:** Map the full request lifecycle across Express routes, Zod validation, JWT auth, services, and Mongoose models.
- **Suggested Prompt for Code0:**
  > Trace the end-to-end flow when a client sends `PATCH /api/applications/:id/status` in this repository. List every file, middleware, validator, service function, and Mongoose model involved, and explain how status history and `appliedDate` are updated.
- **Ground Truth to Independently Verify:**
  - `server/src/app.js` mounts `/api` routes with `helmet`, `cors`, `express.json`, `apiLimiter`, `notFoundHandler`, and `errorHandler`.
  - `server/src/routes/application.routes.js` applies `requireAuth` (`server/src/middleware/auth.js`) and `validate({ params: idParamSchema, body: updateStatusSchema })` (`server/src/middleware/validate.js`).
  - `server/src/controllers/application.controller.js` (`updateStatus`) delegates to `updateApplicationStatus` in `server/src/services/application.service.js`.
  - `updateApplicationStatus` appends to `statusHistory` only when `previousStatus !== status` and sets `appliedDate` if missing and `status !== 'Saved'`.
- **How Code0 Helped:** *(Fill in your real observation)*
- **What I Independently Verified:** *(Fill in exact file/line checks and whether Code0 missed or hallucinated anything)*
- **Final Outcome:** *(Fill in result — e.g., accurate walkthrough, fixed/improved code, or clarified docs)*

---

## Activity 2 — Security & Input Validation Audit
- **Goal:** Review API security, per-user authorization isolation, and CSV export safety.
- **Suggested Prompt for Code0:**
  > Review `server/src/services/application.service.js`, `server/src/validators/application.validator.js`, and `server/src/middleware/errorHandler.js` for security or validation edge cases. Check user data isolation, regex search safety, URL validation, and CSV export injection handling.
- **Ground Truth to Independently Verify:**
  - Every query/mutation scopes by `user: userId` (returning `404` rather than leaking existence to other users).
  - `escapeRegex` escapes special regex characters before building `new RegExp(...)`.
  - `optionalUrl` allows only `http:` and `https:` protocols (rejects `javascript:`).
  - `escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` to neutralize formula injection (CWE-1236).
  - `tests/api.test.js` covers cross-user isolation, invalid ObjectIds, bad URLs, inverted salary ranges, and CSV formula escaping.
- **How Code0 Helped:** *(Fill in your real observation)*
- **What I Independently Verified:** *(Check any suggestion Code0 makes by testing it before applying)*
- **Final Outcome:** *(Document any fix applied or confirmed existing safeguard)*

---

## Activity 3 — MongoDB Aggregation Pipeline Explanation & Edge-Case Check
- **Goal:** Understand and verify the dashboard analytics aggregation pipeline.
- **Suggested Prompt for Code0:**
  > Explain how `getDashboardAnalytics` in `server/src/services/application.service.js` computes `responseRate`, `interviewRate`, `weeklyTrend`, and `upcomingInterviews` using MongoDB `$facet`. Are there any timezone or edge-case issues when a user has 0 applications or only `Saved` applications?
- **Ground Truth to Independently Verify:**
  - Division-by-zero is guarded (`totalApplied > 0 ? ... : 0`).
  - `statusCounts` is mapped over `APPLICATION_STATUSES` so empty statuses still return `count: 0`.
  - `upcomingInterviews` uses `$unwind: '$interviews'` and filters `outcome: 'Pending'`.
  - Potential nuance to check: week boundaries use server local time vs UTC (`setHours(0,0,0,0)` + `$isoWeek`).
- **How Code0 Helped:** *(Fill in your real observation)*
- **What I Independently Verified:** *(Verify against the integration test and live seeded dashboard)*
- **Final Outcome:** *(Record any adjustment or confirmed behavior)*

---

## Activity 4 — Frontend Validation & State Flow Check
- **Goal:** Review client-side validation parity with backend Zod schemas and React API error handling.
- **Suggested Prompt for Code0:**
  > Compare `validateApplicationForm` in `client/src/utils/format.js` and `ApplicationModal.jsx` against `createApplicationSchema` in `server/src/validators/application.validator.js`. Identify any mismatch in field validation rules or error display.
- **Ground Truth to Independently Verify:**
  - Compare `maxlength` rules (e.g., `company` 120 chars, `role` 120 chars, `tags` max 10 items / 30 chars, `notes` 5000 chars) and server field error mapping in `ApplicationModal.jsx`.
  - Check whether `api/client.js` cleanly surfaces `ApiClientError` messages when the server is unreachable or returns `400`/`401`/`409`.
- **How Code0 Helped:** *(Fill in your real observation)*
- **What I Independently Verified:** *(Note exact mismatch or confirm parity, and re-run `npm run build` / `npm run test:client` if you edit anything)*
- **Final Outcome:** *(Record outcome)*

---

## Activity 5 — Unit/Integration Test Gap Analysis
- **Goal:** Identify additional edge-case tests worth adding to `server/tests/api.test.js` or `client/src/utils/format.test.js`.
- **Suggested Prompt for Code0:**
  > Inspect `server/tests/api.test.js` and suggest 3 high-value missing test cases for authentication, validation, or interview management. Provide concrete test code matching the existing `node:test` + `supertest` style.
- **Ground Truth to Independently Verify:**
  - Ensure suggested tests actually execute via `npm test` without leaving stale DB records or using incompatible Jest/Vitest globals.
  - Examples of real gaps to check: expired/invalid JWT token returning `401`, invalid interview date/URL returning `400`, `register` rejecting password shorter than 8 characters, or `Saved -> Saved` not duplicating a `statusHistory` entry.
- **How Code0 Helped:** *(Fill in your real observation)*
- **What I Independently Verified:** *(Confirm test runs and passes cleanly)*
- **Final Outcome:** *(Record exact test count and result)*
