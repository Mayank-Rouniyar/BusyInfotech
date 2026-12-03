# Schema

## Collections & Fields

1. **`users` (`User`)**
   - `name`: String (required, trimmed)
   - `email`: String (required, unique, lowercase, trimmed)
   - `password`: String (required, bcrypt-hashed via pre-save hook)
   - `role`: String enum `["recruiter", "interviewer"]` (required)
   - `isActive`: Boolean (default `true`)
   - `refreshToken`: String (SHA-256 hash of active refresh token, default `null`)
   - `timestamps`: `createdAt`, `updatedAt`

2. **`jobs` (`Job`)**
   - `title`: String (required, trimmed)
   - `department`: String (required, trimmed)
   - `description`: String (required, trimmed)
   - `status`: String enum `["Open", "Closed"]` (default `"Open"`)
   - `isArchived`: Boolean (default `false`)
   - `createdBy`: ObjectId ref `User` (required)
   - `timestamps`: `createdAt`, `updatedAt`

3. **`applications` (`Application`)**
   - `candidateName`: String (required, trimmed)
   - `email`: String (required, lowercase, trimmed)
   - `source`: String (default `"Other"`)
   - `notes`: String (default `""`)
   - `jobId`: ObjectId ref `Job` (required)
   - `stage`: String enum `["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected"]` (default `"Applied"`)
   - `previousStage`: String (default `null`) — stores the exact stage before rejection for reinstatement
   - `interviewers`: `[ObjectId]` ref `User`
   - `appliedAt`: Date (default `Date.now`)
   - `stageChangedAt`: Date (default `Date.now`)
   - `alertDismissedAt`: Date (default `null`)
   - `createdBy`: ObjectId ref `User` (required)
   - Indexes: `{ jobId: 1, stage: 1 }`, `{ interviewers: 1 }`, `{ stageChangedAt: 1 }`, `{ appliedAt: -1 }`

4. **`applicationevents` (`ApplicationEvent`)**
   - `applicationId`: ObjectId ref `Application` (required)
   - `type`: String enum `["APPLICATION_CREATED", "STAGE_CHANGED", "REJECTED", "REINSTATED", "FEEDBACK_ADDED"]` (required)
   - `oldStage`: String (default `null`)
   - `newStage`: String (default `null`)
   - `message`: String (trimmed, default `""`)
   - `performedBy`: ObjectId ref `User` (required)
   - `timestamps`: `createdAt`, `updatedAt`
   - Index: `{ applicationId: 1, createdAt: 1 }`

5. **`interviews` (`Interview`)**
   - `applicationId`: ObjectId ref `Application` (required)
   - `scheduledAt`: Date (required)
   - `status`: String enum `["Scheduled", "Completed", "Cancelled"]` (default `"Scheduled"`)
   - `notes`: String (default `""`)
   - `createdBy`: ObjectId ref `User` (required)
   - Indexes: `{ applicationId: 1, scheduledAt: 1 }`, `{ scheduledAt: 1, status: 1 }`

## Relationships

- **One-to-Many:**
  - `User` → `Job` (`createdBy`)
  - `Job` → `Application` (`jobId`)
  - `Application` → `ApplicationEvent` (`applicationId`)
  - `Application` → `Interview` (`applicationId`)
- **Many-to-Many:**
  - `Application` ↔ `User` (interviewers) via `Application.interviewers[]`

## Database vs Application Constraints

- **Database / Mongoose:** Required fields, enum values, unique user `email`, query indexes, and Mongoose pre-hooks on `ApplicationEvent` blocking `updateOne`, `updateMany`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, and `findOneAndDelete` to enforce timeline immutability.
- **Application Code:** Pipeline stage-transition rules (no skipping forward, no moving backward except reinstatement to `previousStage`), verifying that assigned `interviewers` have `role === "interviewer"`, per-candidate bulk operation error reporting, and role-scoped visibility.

## Deliberate Denormalisation

- `Application.stage`, `Application.previousStage`, `Application.stageChangedAt`, and `Application.alertDismissedAt` live directly on `Application` instead of being recomputed from `ApplicationEvent` on every list/dashboard/stalled-alert query. `ApplicationEvent` remains the append-only audit log.

## What Would Break First at 100x Data

1. **Regex text search (`$or` with case-insensitive `RegExp`)** on `candidateName` and `email` in `GET /api/v1/applications` would trigger collection scans at 100x scale; replacing it with a MongoDB text index or Atlas Search would be the first optimization.
2. **In-memory weekly bucketing** in `dashboard.controller.js` fetches the last quarter's `appliedAt` dates; moving that grouping into a `$dateTrunc` MongoDB aggregation pipeline would keep memory usage constant.
