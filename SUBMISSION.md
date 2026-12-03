# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** <`https://github.com/Mayank-Rouniyar/BusyInfotech.git`>
- **Live application:** Not deployed (configured and verified for local execution on `https://frontend-khaki-eta-60.vercel.app/` and `https://busyinfotech-backend.onrender.com`)

## Notes for the reviewer

- In the deployed version I have enabled the facility of seeding recruiter or interviewer account so you can easily check how the project works without the headache of signing up and logging in. (Note: This feature is made only for easy testing purpose and will not be in actual system)
- Run `npm run seed` inside `backend/` before starting if you want to reset/populate demo data.
- Backend runs on `https://busyinfotech-backend.onrender.com` and Frontend runs on `https://frontend-khaki-eta-60.vercel.app/`.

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
| 1 | User Accounts & Roles (Recruiter / Interviewer) | Done | Separate accounts and permissions for recruiters and interviewers. |
| 2 | Job Openings | Done | Recruiters can create, edit, archive, and restore job openings. Archived jobs are hidden but applications are kept safe. |
| 3 | Applications | Done | Recruiters can add, edit, and view applications under each job opening. |
| 4 | Application Pipeline | Done | Candidates move through interview stages according to fixed rules. Recruiters can reject or reinstate candidates. |
| 5 | Interview Scheduling | Done | Recruiters can assign interviewers, create interview panels, and schedule interviews. |
| 6 | Candidate Search | Done | Recruiters can search, filter, sort, and view candidates page by page. |
| 7 | Bulk Actions & CSV Export | Done | Recruiters can perform actions on multiple candidates and download their details as a CSV file. |
| 8 | Dashboard & Analytics | Done | Displays important statistics, candidate progress, job-wise reports, and weekly charts. |
| 9 | Application History & Feedback | Done | Keeps a permanent record of application updates and feedback. Old records cannot be changed or deleted. |
| 10 | Stalled Application Alerts (>10 Days) | Done | Alerts recruiters when an application has not moved forward for more than 10 days. |

## How much time did you actually spend?

Completed the project in approximately 15-16 hours.

## What would you do next, with another 12 hours?

If I had another 12 hours first thing I will do is test this project with increasing edge case and find if there is any hidden issue or not. Additionally I will think of implementing AI Agents which will automate majority of work for a recruiter/ Interviewer. Additionally I would also add toutorial of how to use the website.


## What are you least happy with in this codebase, and why?

I am least happy as in this project `GET /api/v1/applications` uses case insensitive regex for text search however using Mongo DB Atlas search in later version will be better if the database grows.
