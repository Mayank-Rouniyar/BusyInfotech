# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** <add your public repo URL before submitting>
- **Live application:** Not deployed (configured and verified for local execution on `http://localhost:5173` and `http://localhost:3000`)

## Notes for the reviewer

- Run `npm run seed` inside `backend/` before starting if you want to reset/populate demo data.
- Backend runs on `http://localhost:3000` and Frontend runs on `http://localhost:5173` (Vite proxies `/api` to `http://localhost:3000`).

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Recruiter | `recruiter@ats.local` | `Recruiter@123` |
| Interviewer | `interviewer1@ats.local` | `Interviewer@123` |
| Interviewer | `interviewer2@ats.local` | `Interviewer@123` |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React 18, Vite, Tailwind CSS v4, React Router v6, Axios, Lucide React | Fast SPA development, utility-first styling, clean cookie-based API integration |
| Backend | Node.js, Express 5, Mongoose 9, JWT, bcrypt | Matches existing project architecture with clean REST + RBAC middleware |
| Database | MongoDB Atlas | Managed document database with aggregation pipelines and indexes |
| Hosting | Localhost (not deployed) | Verified locally first per project instructions |

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts & roles (Recruiter / Interviewer) | Done | Server-enforced via `verifyJWT`, `authorizeRoles`, and `checkApplicationAccess` |
| 2 | Job openings (create, edit, archive, restore) | Done | Archived jobs hidden from default views without deleting applications |
| 3 | Applications inside job openings | Done | Create, edit, and view applications per job opening |
| 4 | Pipeline with rules (no skip, reject, reinstate) | Done | Enforced on server; reinstate restores exact `previousStage` |
| 5 | Interview panel & scheduling | Done | Only `interviewer` role users assignable; panel & schedule management |
| 6 | Finding candidates (server-side search/filter/sort/pagination) | Done | Handled via MongoDB queries with total match count |
| 7 | Bulk actions & CSV export | Done | Per-candidate success/refusal report + downloadable CSV snapshot |
| 8 | Dashboard analytics | Done | Headline KPIs, by-stage, by-job, and 13-week quarterly chart |
| 9 | Immutable application history & feedback | Done | `ApplicationEvent` collection with update/delete pre-hooks blocked |
| 10 | Stalled-application alerts (>10 days) | Done | Nav badge count, dismiss per stage, reappears if stalled in new stage |

## How much time did you actually spend?

Completed across iterative backend, frontend, testing, and documentation sessions (~10 hours equivalent scope).

## What would you do next, with another 12 hours?

Add automated React Testing Library / Playwright browser tests, replace regex candidate search with MongoDB Atlas Search for scale, and add structured interview scorecards.

## What are you least happy with in this codebase, and why?

`GET /api/v1/applications` uses case-insensitive regex for text search, which will do collection scans at high volume; an indexed search or `$text` index would scale better.
