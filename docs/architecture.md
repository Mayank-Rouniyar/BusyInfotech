# Architecture

## Moving Pieces & Communication

The application is a two-tier MERN stack web application with a MongoDB Atlas database:

1. **Frontend (`frontend/`)** — A React 18 single-page application built with Vite and Tailwind CSS v4. It uses React Router v6 for client-side routing and Axios (`withCredentials: true`) for HTTP+JSON communication with the backend. During local development, Vite proxies `/api/*` requests to `http://localhost:3000`.
2. **Backend (`backend/`)** — A Node.js + Express 5 REST API server. It handles JWT authentication via HTTP-only cookies (`accessToken` and `refreshToken`), role-based access control (`recruiter` vs `interviewer`), pipeline state machine validation, server-side search/filter/sort/pagination, bulk operations, CSV streaming, and dashboard aggregations.
3. **Database (MongoDB Atlas)** — Stores five Mongoose collections: `users`, `jobs`, `applications`, `applicationevents`, and `interviews`.

## Where Each Piece Runs

- **Local Development:**
  - Frontend Vite dev server runs on `http://localhost:5173`.
  - Backend Express API runs on `http://localhost:3000`.
  - Database runs on MongoDB Atlas (`busyInfotech` database).

## Representative Request Path End-to-End

Example: **Recruiter advances a candidate from `Screening` to `Interview`**

1. The recruiter clicks **Advance to Interview** on `ApplicationDetailPage.jsx`.
2. Axios sends `PATCH /api/v1/applications/:id/stage` with the HTTP-only `accessToken` cookie.
3. Express routes the request through `verifyJWT` (verifies JWT and loads active `req.user`) and `authorizeRoles("recruiter")` (returns `403` if role is `interviewer`).
4. `changeApplicationStage` in `application.controller.js` loads the `Application` document, checks that it is neither `Rejected` nor `Hired`, and verifies the transition matches `PIPELINE_STAGES` (`Applied → Screening → Interview → Offer → Hired`) with no stage skipping.
5. It updates `stage`, `stageChangedAt = new Date()`, and resets `alertDismissedAt = null` in MongoDB, then inserts an immutable `ApplicationEvent` (`STAGE_CHANGED`, `oldStage`, `newStage`, `performedBy`).
6. The server returns `200 OK` with the updated application; the frontend refreshes the detail view and stalled-alerts badge.

## What Was Deliberately Not Built

- **Optional stretch goals** (public careers page, self-service scheduling links, offer letter PDF generation, email digests) were left out to keep focus on the 10 core requirements.
- **Production deployment** was intentionally skipped per project instructions so the system can be verified locally first.
