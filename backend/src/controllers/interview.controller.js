import { Interview } from "../models/interview.model.js";
import { Application } from "../models/application.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const scheduleInterview = asyncHandler(async (req, res) => {
  const { applicationId, scheduledAt, notes } = req.body;

  if (!applicationId || !scheduledAt) {
    throw new ApiError(400, "applicationId and scheduledAt are required");
  }

  const parsedDate = new Date(scheduledAt);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, "Invalid scheduledAt date");
  }

  const application = await Application.findById(applicationId);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  if (application.stage === "Rejected") {
    throw new ApiError(
      400,
      "Cannot schedule an interview for a Rejected application"
    );
  }

  const interview = await Interview.create({
    applicationId,
    scheduledAt: parsedDate,
    status: "Scheduled",
    notes: notes?.trim() || "",
    createdBy: req.user._id,
  });

  const populated = await Interview.findById(interview._id)
    .populate({
      path: "applicationId",
      select: "candidateName email stage jobId interviewers",
      populate: [
        { path: "jobId", select: "title department" },
        { path: "interviewers", select: "name email" },
      ],
    })
    .populate("createdBy", "name email");

  return res
    .status(201)
    .json(new ApiResponse(201, populated, "Interview scheduled successfully"));
});

const getInterviews = asyncHandler(async (req, res) => {
  const { applicationId, status } = req.query;
  const filter = {};

  if (req.user.role === "interviewer") {
    const assignedAppIds = await Application.find({
      interviewers: req.user._id,
    }).distinct("_id");
    if (applicationId) {
      const hasAccess = assignedAppIds.some(
        (id) => String(id) === String(applicationId)
      );
      if (!hasAccess) {
        throw new ApiError(403, "Access denied to this application's interviews");
      }
      filter.applicationId = applicationId;
    } else {
      filter.applicationId = { $in: assignedAppIds };
    }
  } else if (applicationId) {
    filter.applicationId = applicationId;
  }

  if (status && ["Scheduled", "Completed", "Cancelled"].includes(status)) {
    filter.status = status;
  }

  const interviews = await Interview.find(filter)
    .populate({
      path: "applicationId",
      select: "candidateName email stage jobId interviewers",
      populate: [
        { path: "jobId", select: "title department" },
        { path: "interviewers", select: "name email" },
      ],
    })
    .populate("createdBy", "name email")
    .sort({ scheduledAt: 1 })
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, interviews, "Interviews fetched successfully"));
});

const updateInterview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, scheduledAt, notes } = req.body;

  const interview = await Interview.findById(id);
  if (!interview) {
    throw new ApiError(404, "Interview not found");
  }

  if (status !== undefined) {
    if (!["Scheduled", "Completed", "Cancelled"].includes(status)) {
      throw new ApiError(
        400,
        "Status must be Scheduled, Completed, or Cancelled"
      );
    }
    interview.status = status;
  }

  if (scheduledAt !== undefined) {
    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new ApiError(400, "Invalid scheduledAt date");
    }
    interview.scheduledAt = parsedDate;
  }

  if (notes !== undefined) {
    interview.notes = notes.trim();
  }

  await interview.save();

  const populated = await Interview.findById(interview._id)
    .populate({
      path: "applicationId",
      select: "candidateName email stage jobId interviewers",
      populate: [
        { path: "jobId", select: "title department" },
        { path: "interviewers", select: "name email" },
      ],
    })
    .populate("createdBy", "name email");

  return res
    .status(200)
    .json(new ApiResponse(200, populated, "Interview updated successfully"));
});

export { scheduleInterview, getInterviews, updateInterview };
