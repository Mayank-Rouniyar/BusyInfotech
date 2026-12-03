import { Job } from "../models/job.model.js";
import { Application } from "../models/application.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const createJob = asyncHandler(async (req, res) => {
  const { title, department, description, status } = req.body;

  if (!title?.trim() || !department?.trim() || !description?.trim()) {
    throw new ApiError(400, "Title, department, and description are required");
  }

  if (status && !["Open", "Closed"].includes(status)) {
    throw new ApiError(400, "Status must be either 'Open' or 'Closed'");
  }

  const job = await Job.create({
    title: title.trim(),
    department: department.trim(),
    description: description.trim(),
    status: status || "Open",
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, job, "Job opening created successfully"));
});

const getJobs = asyncHandler(async (req, res) => {
  const { includeArchived, archived, status, search } = req.query;
  const filter = {};

  if (req.user.role === "interviewer") {
    // Interviewers can only see non-archived jobs where they are assigned to at least one application
    const assignedJobIds = await Application.find({
      interviewers: req.user._id,
    }).distinct("jobId");
    filter._id = { $in: assignedJobIds };
    filter.isArchived = false;
  } else {
    if (archived === "true") {
      filter.isArchived = true;
    } else if (includeArchived !== "true") {
      filter.isArchived = false;
    }
  }

  if (status && ["Open", "Closed"].includes(status)) {
    filter.status = status;
  }

  if (search?.trim()) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ title: regex }, { department: regex }];
  }

  const jobs = await Job.find(filter)
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  // Attach application counts per job (scoped to interviewer if applicable)
  const appMatch = { jobId: { $in: jobs.map((j) => j._id) } };
  if (req.user.role === "interviewer") {
    appMatch.interviewers = req.user._id;
  }

  const counts = await Application.aggregate([
    { $match: appMatch },
    {
      $group: {
        _id: "$jobId",
        totalApplications: { $sum: 1 },
        activeApplications: {
          $sum: {
            $cond: [
              { $in: ["$stage", ["Applied", "Screening", "Interview", "Offer"]] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));
  const enrichedJobs = jobs.map((job) => {
    const stats = countMap.get(job._id.toString());
    return {
      ...job,
      totalApplications: stats?.totalApplications || 0,
      activeApplications: stats?.activeApplications || 0,
    };
  });

  return res
    .status(200)
    .json(new ApiResponse(200, enrichedJobs, "Job openings fetched successfully"));
});

const getJobById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const job = await Job.findById(id).populate("createdBy", "name email").lean();

  if (!job) {
    throw new ApiError(404, "Job opening not found");
  }

  const appFilter = { jobId: id };
  if (req.user.role === "interviewer") {
    appFilter.interviewers = req.user._id;
  }

  const applications = await Application.find(appFilter)
    .populate("interviewers", "name email role")
    .sort({ appliedAt: -1 })
    .lean();

  if (req.user.role === "interviewer" && applications.length === 0) {
    throw new ApiError(403, "You do not have access to this job opening's pipeline");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { job, applications },
        "Job opening details fetched successfully"
      )
    );
});

const updateJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, department, description, status } = req.body;

  const job = await Job.findById(id);
  if (!job) {
    throw new ApiError(404, "Job opening not found");
  }

  if (status && !["Open", "Closed"].includes(status)) {
    throw new ApiError(400, "Status must be either 'Open' or 'Closed'");
  }

  if (title !== undefined) {
    if (!title.trim()) throw new ApiError(400, "Title cannot be empty");
    job.title = title.trim();
  }
  if (department !== undefined) {
    if (!department.trim()) throw new ApiError(400, "Department cannot be empty");
    job.department = department.trim();
  }
  if (description !== undefined) {
    if (!description.trim()) throw new ApiError(400, "Description cannot be empty");
    job.description = description.trim();
  }
  if (status !== undefined) {
    job.status = status;
  }

  await job.save();

  return res
    .status(200)
    .json(new ApiResponse(200, job, "Job opening updated successfully"));
});

const archiveJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const job = await Job.findById(id);

  if (!job) {
    throw new ApiError(404, "Job opening not found");
  }

  if (job.isArchived) {
    throw new ApiError(400, "Job opening is already archived");
  }

  job.isArchived = true;
  await job.save();

  return res
    .status(200)
    .json(new ApiResponse(200, job, "Job opening archived successfully"));
});

const restoreJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const job = await Job.findById(id);

  if (!job) {
    throw new ApiError(404, "Job opening not found");
  }

  if (!job.isArchived) {
    throw new ApiError(400, "Job opening is not archived");
  }

  job.isArchived = false;
  await job.save();

  return res
    .status(200)
    .json(new ApiResponse(200, job, "Job opening restored successfully"));
});

export {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  archiveJob,
  restoreJob,
};
