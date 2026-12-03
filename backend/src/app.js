
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import userRouter from "./routes/user.route.js";
import jobRouter from "./routes/job.route.js";
import applicationRouter from "./routes/application.route.js";
import interviewRouter from "./routes/interview.route.js";
import dashboardRouter from "./routes/dashboard.route.js";
import { ApiError } from "./utils/ApiError.js";

const app = express();

// Allowed frontend origins
const envOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [];

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://frontend-khaki-eta-60.vercel.app",
  ...envOrigins,
];

// Request logging for Render
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.originalUrl}`);

  res.on("finish", () => {
    console.log(`[RESPONSE] ${res.statusCode} ${req.originalUrl}`);
  });

  next();
});

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log(`[CORS BLOCKED] Origin: ${origin}`);
      return callback(new ApiError(403, "Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Common middleware
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());

// Health check
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ATS API is healthy",
  });
});

// API routes
app.use("/api/v1/users", userRouter);
app.use("/api/v1/jobs", jobRouter);
app.use("/api/v1/applications", applicationRouter);
app.use("/api/v1/interviews", interviewRouter);
app.use("/api/v1/dashboard", dashboardRouter);

// Global JSON error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors || [];

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `Duplicate value for ${field}`;
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
  });
});

export { app };
