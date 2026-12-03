# Plan

## Sessions & Build Order

1. **Session 1 — Auth, Models & Core Setup:** Set up Express, MongoDB connection, `User`/`Job`/`Application`/`ApplicationEvent`/`Interview` Mongoose schemas, JWT cookie auth (`login`, `register`, `refresh-token`, `logout`), and RBAC middlewares (`verifyJWT`, `authorizeRoles`, `checkApplicationAccess`).
2. **Session 2 — Core Backend APIs:** Implemented `job.controller.js` (CRUD + archive/restore), `application.controller.js` (pipeline rules, rejection/reinstatement, interviewer panel validation, server-side search/filter/sort/pagination, bulk advance/reject, CSV export, stalled alerts), `interview.controller.js`, and `dashboard.controller.js`, plus `seed.js`.
3. **Session 3 — Frontend React + Tailwind UI:** Scaffolded Vite + React + Tailwind v4, built Axios refresh-token interceptor, `AuthContext`, `Layout` with stalled-alert badge, `LoginPage`, `DashboardPage`, `JobsPage`, `JobDetailPage`, `ApplicationsPage`, `ApplicationDetailPage`, `InterviewsPage`, `AlertsPage`, and `UsersPage`.
4. **Session 4 — Integration Testing & Docs:** Ran end-to-end API tests against MongoDB Atlas, fixed discovered issues (trailing-slash URI handling in `db/index.js`, duplicate export in `user.controller.js`), verified `vite build`, and completed documentation.

## Estimates vs Actual

- Backend controllers & pipeline rules took roughly as planned; debugging the MongoDB Atlas URI double-slash and ESM duplicate export added ~20 minutes during verification.
- Frontend implementation was straightforward once the API response shapes (`ApiResponse`) were aligned.

## What Was Cut

- Optional stretch items (public careers page, offer letter generator, email digests) were cut to focus completely on the 10 core requirements and thorough local verification.
