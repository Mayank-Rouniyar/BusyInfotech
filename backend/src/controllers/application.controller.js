import { Application } from "../models/application.model.js";
import { ApplicationEvent } from "../models/applicationEvent.model.js";
import { Job } from "../models/job.model.js";
import { User } from "../models/user.model.js";
import { Interview } from "../models/interview.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const PIPELINE_STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired"];
const ACTIVE_STAGES = ["Applied", "Screening", "Interview", "Offer"];
const ALL_STAGES = [...PIPELINE_STAGES, "Rejected"];
const STALLED_DAYS = 10;
const STALLED_MS = STALLED_DAYS * 24 * 60 * 60 * 1000;

const validateInterviewerIds = async (interviewerIds) => {
  if (!Array.isArray(interviewerIds)) {
    throw new ApiError(400, "interviewers must be an array of user IDs");
  }
  const uniqueIds = [...new Set(interviewerIds.map((id) => String(id)))];
  if (uniqueIds.length === 0) return [];

  const users = await User.find({
    _id: { $in: uniqueIds },
    role: "interviewer",
    isActive: true,
  }).select("_id");

  if (users.length !== uniqueIds.length) {
    throw new ApiError(
      400,
      "Only active users with the 'interviewer' role can be assigned to an interview panel"
    );
  }
  return uniqueIds;
};

const advanceSingleApplication = async (
  application,
  targetStage,
  performedBy,
  message = ""
) => {
  if (application.stage === "Rejected") {
    throw new ApiError(
      400,
      "Cannot advance a Rejected application. Reinstate it first."
    );
  }

  if (application.stage === "Hired") {
    throw new ApiError(
      400,
      "Application is already at the final stage (Hired) and cannot advance further."
    );
  }

  const currentIndex = PIPELINE_STAGES.indexOf(application.stage);
  const nextStage = PIPELINE_STAGES[currentIndex + 1];

  if (targetStage) {
    if (!ALL_STAGES.includes(targetStage)) {
      throw new ApiError(400, `Invalid stage '${targetStage}'.`);
    }
    if (targetStage === "Rejected") {
      throw new ApiError(
        400,
        "Use the reject endpoint to mark an application as Rejected."
      );
    }
    if (targetStage === application.stage) {
      throw new ApiError(
        400,
        `Application is already in '${application.stage}' stage.`
      );
    }
    const targetIndex = PIPELINE_STAGES.indexOf(targetStage);
    if (targetIndex < currentIndex) {
      throw new ApiError(
        400,
        `Cannot move application backward from '${application.stage}' to '${targetStage}'.`
      );
    }
    if (targetStage !== nextStage) {
      throw new ApiError(
        400,
        `Cannot skip stages: application in '${application.stage}' can only advance to '${nextStage}', not '${targetStage}'.`
      );
    }
  }

  const oldStage = application.stage;
  application.stage = nextStage;
  application.stageChangedAt = new Date();
  application.alertDismissedAt = null;
  await application.save();

  await ApplicationEvent.create({
    applicationId: application._id,
    type: "STAGE_CHANGED",
    oldStage,
    newStage: nextStage,
    message: message?.trim() || `Advanced from ${oldStage} to ${nextStage}`,
    performedBy,
  });

  return { oldStage, newStage: nextStage };
};

const rejectSingleApplication = async (application, performedBy, reason = "") => {
  if (application.stage === "Rejected") {
    throw new ApiError(400, "Application is already Rejected.");
  }

  const oldStage = application.stage;
  application.previousStage = oldStage;
  application.stage = "Rejected";
  application.stageChangedAt = new Date();
  application.alertDismissedAt = null;
  await application.save();

  await ApplicationEvent.create({
    applicationId: application._id,
    type: "REJECTED",
    oldStage,
    newStage: "Rejected",
    message: reason?.trim() || `Rejected from ${oldStage}`,
    performedBy,
  });

  return { oldStage, newStage: "Rejected" };
};

const isApplicationStalled = (app) => {
  if (!ACTIVE_STAGES.includes(app.stage)) return false;
  const ageMs = Date.now() - new Date(app.stageChangedAt).getTime();
  return ageMs > STALLED_MS;
};

const isAlertActive = (app) => {
  if (!isApplicationStalled(app)) return false;
  if (!app.alertDismissedAt) return true;
  return new Date(app.alertDismissedAt) < new Date(app.stageChangedAt);
};

const createApplication = asyncHandler(async (req, res) => {
  const { candidateName, email, source, notes, jobId, interviewers } = req.body;

  if (!candidateName?.trim() || !email?.trim() || !jobId) {
    throw new ApiError(
      400,
      "Candidate name, email, and job opening (jobId) are required"
    );
  }

  const job = await Job.findById(jobId);
  if (!job) {
    throw new ApiError(404, "Job opening not found");
  }
  if (job.isArchived) {
    throw new ApiError(
      400,
      "Cannot add an application to an archived job opening"
    );
  }

  const validatedInterviewers = interviewers
    ? await validateInterviewerIds(interviewers)
    : [];

  const now = new Date();
  const application = await Application.create({
    candidateName: candidateName.trim(),
    email: email.trim().toLowerCase(),
    source: source?.trim() || "Other",
    notes: notes?.trim() || "",
    jobId,
    stage: "Applied",
    interviewers: validatedInterviewers,
    appliedAt: now,
    stageChangedAt: now,
    createdBy: req.user._id,
  });

  await ApplicationEvent.create({
    applicationId: application._id,
    type: "APPLICATION_CREATED",
    oldStage: null,
    newStage: "Applied",
    message: `Application created for ${job.title}`,
    performedBy: req.user._id,
  });

  const populated = await Application.findById(application._id)
    .populate("jobId", "title department status isArchived")
    .populate("interviewers", "name email role");

  return res
    .status(201)
    .json(new ApiResponse(201, populated, "Application created successfully"));
});

const getApplications = asyncHandler(async (req, res) => {
  const {
    search,
    jobId,
    stage,
    source,
    sortBy = "appliedAt",
    sortOrder = "desc",
    page = 1,
    limit = 10,
    includeArchived,
  } = req.query;

  const filter = {};

  // Interviewers only see applications they are assigned to
  if (req.user.role === "interviewer") {
    filter.interviewers = req.user._id;
  }

  if (jobId) {
    filter.jobId = jobId;
  } else if (includeArchived !== "true") {
    const activeJobIds = await Job.find({ isArchived: false }).distinct("_id");
    filter.jobId = { $in: activeJobIds };
  }

  if (stage && ALL_STAGES.includes(stage)) {
    filter.stage = stage;
  }

  if (source?.trim()) {
    filter.source = source.trim();
  }

  if (search?.trim()) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ candidateName: regex }, { email: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;
  const order = sortOrder === "asc" ? 1 : -1;

  const sortFieldMap = {
    appliedAt: "appliedAt",
    stage: "stage",
    updatedAt: "updatedAt",
    stageChangedAt: "stageChangedAt",
  };
  const resolvedSortField = sortFieldMap[sortBy] || "appliedAt";

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate("jobId", "title department status isArchived")
      .populate("interviewers", "name email role")
      .sort({ [resolvedSortField]: order, _id: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Application.countDocuments(filter),
  ]);

  const enriched = applications.map((app) => ({
    ...app,
    isStalled: isApplicationStalled(app),
    isAlertActive: isAlertActive(app),
    daysInStage: Math.floor(
      (Date.now() - new Date(app.stageChangedAt).getTime()) /
        (24 * 60 * 60 * 1000)
    ),
  }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        applications: enriched,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      "Applications fetched successfully"
    )
  );
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.application._id)
    .populate("jobId", "title department status isArchived")
    .populate("interviewers", "name email role")
    .populate("createdBy", "name email")
    .lean();

  const [timeline, interviews] = await Promise.all([
    ApplicationEvent.find({ applicationId: application._id })
      .populate("performedBy", "name email role")
      .sort({ createdAt: 1 })
      .lean(),
    Interview.find({ applicationId: application._id })
      .populate("createdBy", "name email")
      .sort({ scheduledAt: 1 })
      .lean(),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        application: {
          ...application,
          isStalled: isApplicationStalled(application),
          isAlertActive: isAlertActive(application),
          daysInStage: Math.floor(
            (Date.now() - new Date(application.stageChangedAt).getTime()) /
              (24 * 60 * 60 * 1000)
          ),
        },
        timeline,
        interviews,
      },
      "Application details fetched successfully"
    )
  );
});

const updateApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { candidateName, email, source, notes, jobId } = req.body;

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  if (candidateName !== undefined) {
    if (!candidateName.trim()) {
      throw new ApiError(400, "Candidate name cannot be empty");
    }
    application.candidateName = candidateName.trim();
  }
  if (email !== undefined) {
    if (!email.trim()) {
      throw new ApiError(400, "Email cannot be empty");
    }
    application.email = email.trim().toLowerCase();
  }
  if (source !== undefined) {
    application.source = source.trim() || "Other";
  }
  if (notes !== undefined) {
    application.notes = notes.trim();
  }
  if (jobId !== undefined && String(jobId) !== String(application.jobId)) {
    const job = await Job.findById(jobId);
    if (!job || job.isArchived) {
      throw new ApiError(400, "Target job opening not found or is archived");
    }
    application.jobId = jobId;
  }

  await application.save();

  const updated = await Application.findById(application._id)
    .populate("jobId", "title department status isArchived")
    .populate("interviewers", "name email role");

  return res
    .status(200)
    .json(new ApiResponse(200, updated, "Application updated successfully"));
});

const changeApplicationStage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { stage, message } = req.body || {};

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  const transition = await advanceSingleApplication(
    application,
    stage,
    req.user._id,
    message
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { application, ...transition },
        `Application moved to ${transition.newStage}`
      )
    );
});

const rejectApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body || {};

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  const transition = await rejectSingleApplication(
    application,
    req.user._id,
    reason
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { application, ...transition },
        "Application marked as Rejected"
      )
    );
});

const reinstateApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body || {};

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  if (application.stage !== "Rejected" || !application.previousStage) {
    throw new ApiError(
      400,
      "Only a Rejected application with a recorded previous stage can be reinstated"
    );
  }

  const restoredStage = application.previousStage;
  application.stage = restoredStage;
  application.previousStage = null;
  application.stageChangedAt = new Date();
  application.alertDismissedAt = null;
  await application.save();

  await ApplicationEvent.create({
    applicationId: application._id,
    type: "REINSTATED",
    oldStage: "Rejected",
    newStage: restoredStage,
    message: reason?.trim() || `Reinstated back to ${restoredStage}`,
    performedBy: req.user._id,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { application, oldStage: "Rejected", newStage: restoredStage },
        `Application reinstated to ${restoredStage}`
      )
    );
});

const assignInterviewers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { interviewerIds } = req.body;

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  const validatedIds = await validateInterviewerIds(interviewerIds || []);
  application.interviewers = validatedIds;
  await application.save();

  const updated = await Application.findById(application._id).populate(
    "interviewers",
    "name email role"
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, updated, "Interview panel updated successfully")
    );
});

const addFeedback = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) {
    throw new ApiError(400, "Feedback message is required");
  }

  const event = await ApplicationEvent.create({
    applicationId: req.application._id,
    type: "FEEDBACK_ADDED",
    oldStage: null,
    newStage: null,
    message: message.trim(),
    performedBy: req.user._id,
  });

  const populatedEvent = await ApplicationEvent.findById(event._id).populate(
    "performedBy",
    "name email role"
  );

  return res
    .status(201)
    .json(
      new ApiResponse(201, populatedEvent, "Feedback added to timeline")
    );
});

const bulkAdvanceApplications = asyncHandler(async (req, res) => {
  const { applicationIds } = req.body;
  if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
    throw new ApiError(400, "applicationIds must be a non-empty array");
  }

  const succeeded = [];
  const failed = [];

  for (const appId of applicationIds) {
    try {
      const app = await Application.findById(appId);
      if (!app) {
        failed.push({
          applicationId: appId,
          candidateName: "Unknown",
          reason: "Application not found",
        });
        continue;
      }

      const { oldStage, newStage } = await advanceSingleApplication(
        app,
        null,
        req.user._id
      );
      succeeded.push({
        applicationId: app._id,
        candidateName: app.candidateName,
        oldStage,
        newStage,
      });
    } catch (err) {
      const app = await Application.findById(appId).select("candidateName").lean();
      failed.push({
        applicationId: appId,
        candidateName: app?.candidateName || "Unknown",
        reason: err.message || "Could not advance application",
      });
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        succeeded,
        failed,
        summary: {
          total: applicationIds.length,
          succeededCount: succeeded.length,
          failedCount: failed.length,
        },
      },
      `Bulk advance completed: ${succeeded.length} succeeded, ${failed.length} refused`
    )
  );
});

const bulkRejectApplications = asyncHandler(async (req, res) => {
  const { applicationIds, reason } = req.body;
  if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
    throw new ApiError(400, "applicationIds must be a non-empty array");
  }

  const succeeded = [];
  const failed = [];

  for (const appId of applicationIds) {
    try {
      const app = await Application.findById(appId);
      if (!app) {
        failed.push({
          applicationId: appId,
          candidateName: "Unknown",
          reason: "Application not found",
        });
        continue;
      }

      const { oldStage, newStage } = await rejectSingleApplication(
        app,
        req.user._id,
        reason
      );
      succeeded.push({
        applicationId: app._id,
        candidateName: app.candidateName,
        oldStage,
        newStage,
      });
    } catch (err) {
      const app = await Application.findById(appId).select("candidateName").lean();
      failed.push({
        applicationId: appId,
        candidateName: app?.candidateName || "Unknown",
        reason: err.message || "Could not reject application",
      });
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        succeeded,
        failed,
        summary: {
          total: applicationIds.length,
          succeededCount: succeeded.length,
          failedCount: failed.length,
        },
      },
      `Bulk reject completed: ${succeeded.length} succeeded, ${failed.length} refused`
    )
  );
});

const escapeCsvCell = (value) => {
  const str = String(value ?? "");
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
};

const exportApplicationsCsv = asyncHandler(async (req, res) => {
  const activeJobIds = await Job.find({ isArchived: false }).distinct("_id");
  const filter = {
    jobId: { $in: activeJobIds },
    stage: { $in: ACTIVE_STAGES },
  };

  if (req.user.role === "interviewer") {
    filter.interviewers = req.user._id;
  }

  const applications = await Application.find(filter)
    .populate("jobId", "title department")
    .populate("interviewers", "name")
    .sort({ appliedAt: -1 })
    .lean();

  const headers = [
    "Candidate Name",
    "Email",
    "Job Opening",
    "Department",
    "Current Stage",
    "Source",
    "Interviewers",
    "Applied At",
    "Stage Changed At",
  ];

  const rows = applications.map((app) => [
    escapeCsvCell(app.candidateName),
    escapeCsvCell(app.email),
    escapeCsvCell(app.jobId?.title || ""),
    escapeCsvCell(app.jobId?.department || ""),
    escapeCsvCell(app.stage),
    escapeCsvCell(app.source),
    escapeCsvCell((app.interviewers || []).map((i) => i.name).join("; ")),
    escapeCsvCell(new Date(app.appliedAt).toISOString()),
    escapeCsvCell(new Date(app.stageChangedAt).toISOString()),
  ]);

  const csvContent = [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.join(","))].join(
    "\r\n"
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="pipeline-snapshot.csv"'
  );
  return res.status(200).send(csvContent);
});

const getStalledAlerts = asyncHandler(async (req, res) => {
  const activeJobIds = await Job.find({ isArchived: false }).distinct("_id");
  const cutoff = new Date(Date.now() - STALLED_MS);

  const alerts = await Application.find({
    jobId: { $in: activeJobIds },
    stage: { $in: ACTIVE_STAGES },
    stageChangedAt: { $lt: cutoff },
    $or: [
      { alertDismissedAt: null },
      { $expr: { $lt: ["$alertDismissedAt", "$stageChangedAt"] } },
    ],
  })
    .populate("jobId", "title department")
    .populate("interviewers", "name email")
    .sort({ stageChangedAt: 1 })
    .lean();

  const enriched = alerts.map((app) => ({
    ...app,
    daysInStage: Math.floor(
      (Date.now() - new Date(app.stageChangedAt).getTime()) /
        (24 * 60 * 60 * 1000)
    ),
  }));

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { alerts: enriched, count: enriched.length },
        "Stalled application alerts fetched successfully"
      )
    );
});

const dismissStalledAlert = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const application = await Application.findById(id);

  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  application.alertDismissedAt = new Date();
  await application.save();

  return res
    .status(200)
    .json(
      new ApiResponse(200, application, "Stalled alert dismissed for current stage")
    );
});

export {
  createApplication,
  getApplications,
  getApplicationById,
  updateApplication,
  changeApplicationStage,
  rejectApplication,
  reinstateApplication,
  assignInterviewers,
  addFeedback,
  bulkAdvanceApplications,
  bulkRejectApplications,
  exportApplicationsCsv,
  getStalledAlerts,
  dismissStalledAlert,
};
