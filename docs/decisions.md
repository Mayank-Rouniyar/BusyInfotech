
# Decisions

## Decision 1 — Secure User Authentication

- **Chose:** Store access and refresh tokens in HTTP-only cookies. Refresh tokens are securely hashed and automatically updated when refreshed.
- **Rejected:** Storing login tokens in `localStorage`.
- **Why:** HTTP-only cookies make it harder for attackers to steal login tokens through malicious scripts. Users can also stay logged in without manually signing in again.

## Decision 2 — Permanent Application History

- **Chose:** Store application history in a separate `ApplicationEvent` collection and prevent old records from being edited or deleted.
- **Rejected:** Storing the entire history inside the `Application` document.
- **Why:** Keeps application data organized and maintains a permanent record of candidate stage changes and interviewer feedback.

## Decision 3 — Faster Stalled Application Alerts

- **Chose:** Store the last stage change date and alert dismissal date directly in the `Application` collection.
- **Rejected:** Checking the complete application history every time an alert is needed.
- **Why:** Makes it faster to find applications that have not moved forward for more than 10 days. If a candidate moves to a new stage, the alert timer starts again.

## Decision 4 — Handling Bulk Actions

- **Chose:** Process each candidate separately during bulk advance and bulk rejection. Show which candidates were successful and which failed, along with the reason.
- **Rejected:** Stopping the entire operation if one candidate cannot be updated.
- **Why:** Allows valid candidates to be updated even if some candidates cannot be processed.

## Decision 5 — Job Access for Interviewers

- **Chose:** Allow interviewers to view only job openings that contain candidates assigned to them. They cannot create, edit, or archive jobs.
- **Rejected:** Completely blocking interviewers from viewing the jobs list.
- **Why:** Interviewers need to see relevant job openings to filter their assigned candidates. This approach provides the required access without exposing unrelated jobs.
