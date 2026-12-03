# AI prompts

AI was used selectively during development, mainly to improve the frontend UI, generate fake data for testing, and help debug a few development issues.

## Improving Frontend UI

### Prompt

Improve the UI of the existing React application using Tailwind CSS. Make all pages clean, modern, consistent, and responsive. Improve the dashboard, navigation, job listings, application tables, forms, and other components. Keep the existing API integration and business logic unchanged.

### What you got

UI improvements for page layouts, colors, spacing, buttons, tables, forms, cards, and responsive designs.

### What you corrected

Reviewed the changes across pages, adjusted styling where needed, and ensured that existing functionality was not affected.

## Generating Fake Data for Testing

### Prompt

Generate realistic fictional data for recruiters, interviewers, jobs, candidates, applications, and interviews using the existing Mongoose models. Include applications in different pipeline stages and some older than 10 days to test stalled-application alerts.

### What you got

A sample data seeding script with fictional records for testing different application scenarios.

### What you corrected

Checked database relationships, user roles, and schema compatibility to ensure the generated data worked correctly.

## Debugging Development Errors

### Prompt

Analyze the reported error and the related code. Identify its root cause and suggest the smallest possible fix without changing unrelated functionality.

### What you got

Explanations of possible error causes and suggestions for fixing them.

### What you corrected

Verified the suggested fixes and made necessary changes, including fixing the MongoDB connection URI and a duplicate export issue in the backend.

## Improving Forms and User Experience

### Prompt

Review the existing forms, buttons, navigation, and user interactions. Improve validation messages, loading states, empty states, and error feedback to make the application easier to use.

### What you got

Suggestions for improving form layouts, validation feedback, and user interaction states.

### What you corrected

Adjusted the suggestions to match the existing application flow and checked that the UI behaved correctly with the backend APIs.