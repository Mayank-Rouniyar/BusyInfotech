# Decisions

## Decision 1 — HTTP-Only Cookie JWTs with Refresh Token Rotation

- **Chose:** Access + refresh JWTs stored in `httpOnly` cookies, with SHA-256 hashed refresh tokens persisted on `User` and rotated on refresh.
- **Rejected:** Storing JWTs in `localStorage`.
- **Why:** Prevents XSS token theft while supporting automatic transparent token refresh via the Axios 401 interceptor.

## Decision 2 — Append-Only `ApplicationEvent` Collection with Pre-Hooks

- **Chose:** A separate `ApplicationEvent` collection with Mongoose `pre` hooks blocking update/delete operations, rather than embedding an array inside `Application`.
- **Rejected:** Embedding `timeline: []` inside the `Application` document.
- **Why:** Keeps `Application` documents small and enforces immutability at the schema/middleware layer for both stage transitions and interviewer feedback.

## Decision 3 — Denormalised `stageChangedAt` & `alertDismissedAt` on `Application`

- **Chose:** Storing `stageChangedAt` and `alertDismissedAt` on `Application`, resetting `alertDismissedAt` to `null` on every stage change, and checking `alertDismissedAt < stageChangedAt`.
- **Rejected:** Computing stalled duration by scanning `ApplicationEvent` history on every request.
- **Why:** Allows indexed MongoDB queries for stalled alerts (`> 10 days`) and guarantees that a dismissed alert reappears if the candidate advances and stalls again in the new stage.

## Decision 4 — Per-Item Processing for Bulk Advance & Bulk Reject

- **Chose:** Iterating through `applicationIds` in `bulkAdvanceApplications` / `bulkRejectApplications` and collecting `{ succeeded, failed }` arrays.
- **Rejected:** Failing the entire batch inside a single transaction if one candidate is ineligible (e.g., already `Rejected` or `Hired`).
- **Why:** Matches requirement 7 explicitly: the UI displays per-candidate outcomes and refusal reasons without blocking valid transitions.

## Decision 5 — Scoped Job Visibility for Interviewers

- **Chose:** Returning only non-archived jobs where an interviewer has at least one assigned application on `GET /api/v1/jobs` (while blocking job creation/editing/archiving with `403`).
- **Rejected:** Completely blocking `GET /api/v1/jobs` for interviewers.
- **Why:** **Later reversed:** Initially considered blocking `/jobs` entirely for interviewers, but the Candidates page filter dropdown needs the list of openings relevant to the interviewer's assigned candidates. Scoping `/jobs` to assigned openings preserves strict pipeline isolation while keeping filtering functional.
