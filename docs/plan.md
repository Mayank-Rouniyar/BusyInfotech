
# Plan

## Development Sessions & Build Order

1. **Session 1 — Authentication, Database & Setup:** Set up the Express server and MongoDB connection. Created database models for Users, Jobs, Applications, Application Events, and Interviews. Added login, registration, token refresh, logout, and role-based access for recruiters and interviewers.

2. **Session 2 — Backend Development:** Built APIs for creating, editing, archiving, and restoring jobs. Added application management, candidate search, filtering, sorting, pagination, interview scheduling, bulk actions, CSV export, stalled application alerts, and dashboard statistics. Also created the database seed script.

3. **Session 3 — Frontend Development:** Built the React and Tailwind CSS interface. Added login, dashboard, job listings, job details, candidate applications, application details, interview management, alerts, and user management pages. Connected the frontend to backend APIs and handled automatic token refresh.

4. **Session 4 — Testing & Documentation:** Tested backend APIs with MongoDB Atlas, fixed database connection and code export issues, checked the frontend production build, and completed the project documentation.

## Estimated Time vs Actual Work

- Backend development was completed almost as planned. Some extra time was needed to fix MongoDB connection and code export issues.
- Frontend development went smoothly after connecting the APIs and matching the data formats between frontend and backend.

## Features Not Included

- Some optional features were not included so that more time could be spent completing and testing the main 10 requirements.
- The excluded features were:
  - Public careers page.
  - Offer letter generation.
  - Email notifications and regular email updates.
