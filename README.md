
# ATS - Applicant Tracking System

## About the Project

ATS is a web application that helps companies manage their hiring process in one place. Recruiters can create job openings, manage candidates, track their progress, and schedule interviews.

Interviewers can view candidates assigned to them and submit feedback. The system also provides a dashboard to track hiring activities and alerts for applications that have not moved forward for more than 10 days.

## Features

### 1. User Authentication and Roles
- Secure login and registration.
- Two roles: Recruiter and Interviewer.
- Different permissions for each role.
- Backend checks to prevent unauthorized access.

### 2. Job Management
- Create and edit job openings.
- Archive and restore jobs.
- Archived jobs remain in the database along with their applications.

### 3. Application Management
- Add and edit candidate applications.
- Each application belongs to a job opening.
- Store candidate details, application source, and notes.

### 4. Hiring Pipeline
Candidates move through these stages:

`Applied → Screening → Interview → Offer → Hired`

- Candidates can be rejected from any stage.
- Rejected applications can be reinstated to their previous stage.
- Candidates cannot skip stages.

### 5. Interviewer Management
- Assign multiple interviewers to an application.
- Interviewers can manage their assigned applications.
- Interviewers can submit feedback.

### 6. Search and Filters
- Search candidates by name or email.
- Filter by job, stage, and source.
- Sort applications by date, stage, or last update.
- Server-side pagination.

### 7. Bulk Actions and CSV Export
- Select multiple applications.
- Bulk advance or reject candidates.
- View the success or failure result for each candidate.
- Export application data as a CSV file.

### 8. Dashboard
- View open jobs and active applications.
- Track interviews scheduled this week.
- View hires made this month.
- See applications by job and hiring stage.
- View weekly application statistics.

### 9. Application History
- Track application creation and stage changes.
- Record rejections and reinstatements.
- Store interviewer feedback.
- Keep application history protected from editing and deletion.

### 10. Stalled Application Alerts
- Identify applications that have stayed in the same stage for more than 10 days.
- Show pending alert count in the navigation bar.
- Allow recruiters to dismiss alerts.
- Show alerts again if an application gets stuck at a new stage.

## Technology Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas
- **Authentication:** JWT with HTTP-only cookies
- **API Communication:** Axios
- **Version Control:** Git and GitHub

## Project Structure

```text
ATS/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── utils/
│   │   ├── db/
│   │   └── seed.js
│   └── .env.example
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── context/
│       └── services/
│
└── docs/
    ├── architecture.md
    ├── schema.md
    ├── plan.md
    ├── decisions.md
    └── ai-prompts.md
```

## Local Setup

### Prerequisites

- Node.js 18 or above
- MongoDB Atlas account or local MongoDB
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd ATS
```

### 2. Start the Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` and add your MongoDB connection string and JWT secrets.

```bash
npm run seed
npm run dev
```

The backend will run at:

`http://localhost:3000`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will run at:

`http://localhost:5173`

## Demo Credentials

After running the seed script, use these accounts:

| Role | Email | Password |
|---|---|---|
| Recruiter | recruiter@ats.local | Recruiter@123 |
| Interviewer | interviewer1@ats.local | Interviewer@123 |
| Interviewer | interviewer2@ats.local | Interviewer@123 |

## Documentation

Additional project details are available in the `docs/` folder:

- `architecture.md` - Project architecture and working.
- `schema.md` - Database structure and relationships.
- `plan.md` - Development plan and progress.
- `decisions.md` - Important technical decisions.
- `ai-prompts.md` - AI prompts used during development.

## Environment Variables

The backend requires the following environment variables:

- `PORT`
- `MONGODB_URI`
- `NODE_ENV`
- `CORS_ORIGIN`
- `ACCESS_TOKEN_SECRET`
- `ACCESS_TOKEN_EXPIRY`
- `REFRESH_TOKEN_SECRET`
- `REFRESH_TOKEN_EXPIRY`

Never commit your actual `.env` file or secret credentials to GitHub.
