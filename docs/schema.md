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


## Database vs Application Rules

- **Database / Mongoose:** Makes sure required fields are filled, only valid values are saved, user emails are unique, and important fields have proper indexes. It also prevents old application history records from being changed or deleted.
- **Application Code:** Controls how candidates move between hiring stages, ensures only interviewers can be assigned to interviews, reports errors during bulk actions, and makes sure users can only access the data they are allowed to see.

## Why Some Data Is Stored Separately

- The current application stage, previous stage, stage change date, and alert dismissal date are stored directly in the `Application` collection. This makes it faster to display candidate lists, dashboards, and pending alerts. The `ApplicationEvent` collection keeps a permanent history of all application changes.

## What Could Become Slow with 100x More Data?

1. **Candidate Search:** Searching candidate names and emails using the current regex method may become slow when the database grows. Using MongoDB indexes or Atlas Search would make searching faster.
2. **Dashboard Reports:** The dashboard currently processes weekly application data in the application code. Moving this calculation to MongoDB would reduce memory usage and improve performance.
