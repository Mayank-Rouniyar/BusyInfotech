
# Architecture

## Main Parts of the Application & How They Work Together

The application is built using the MERN stack and has three main parts:

1. **Frontend (`frontend/`)** — Built using React 18, Vite, and Tailwind CSS. It provides the user interface for recruiters and interviewers. React Router handles page navigation, and Axios is used to communicate with the backend. During local development, API requests are sent to the backend automatically.

2. **Backend (`backend/`)** — Built using Node.js and Express 5. It handles user login, authentication, and permissions. It also manages job openings, candidate applications, interview stages, candidate search, bulk actions, CSV exports, and dashboard reports.

3. **Database (MongoDB Atlas)** — Stores all application data in five collections: `users`, `jobs`, `applications`, `applicationevents`, and `interviews`.

## Where Each Part Runs

- **Local Development:**
  - Frontend runs at `http://localhost:5173`.
  - Backend runs at `http://localhost:3000`.
  - Database is hosted on MongoDB Atlas (`busyInfotech` database).

## How a Request Works (Step by Step)

Example: **A recruiter moves a candidate from Screening to Interview.**

1. The recruiter clicks the **Advance to Interview** button on the candidate details page.
2. The frontend sends a request to the backend to update the candidate's interview stage.
3. The backend checks whether the user is logged in and has recruiter permissions.
4. It checks whether the candidate can move to the next stage. Candidates cannot skip stages or move forward if they are already rejected or hired.
5. If everything is valid, the backend updates the candidate's stage in MongoDB and saves the change in the application history.
6. The backend sends the updated application details to the frontend. The page and pending-alert count are then refreshed.

## Features Not Included

- Some optional features were not included so the main 10 requirements could be completed properly.
- These features include:
  - Public careers page.
  - Self-service interview scheduling links.
  - Offer letter PDF generation.
  - Email notifications and regular email updates.
- **Production Deployment:** The application has not been deployed online because the project instructions require it to be tested locally first.
