import { Job } from "../models/job.model.js";
import { Application } from "../models/application.model.js";
import { Interview } from "../models/interview.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const ACTIVE_STAGES = ["Applied", "Screening", "Interview", "Offer"];
const ALL_STAGES = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];
const STALLED_MS = 10 * 24 * 60 * 60 * 1000;

const getStartOfWeek = (date) => {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon...
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const isInterviewer = req.user.role === "interviewer";

  const activeJobs = await Job.find({ isArchived: false })
    .select("_id title department status")
    .lean();
  const activeJobIds = activeJobs.map((j) => j._id);

  const appScope = { jobId: { $in: activeJobIds } };
  if (isInterviewer) {
    appScope.interviewers = req.user._id;
  }

  // Week bounds (Monday 00:00 to Sunday 23:59:59.999)
  const weekStart = getStartOfWeek(now);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  // Month bounds
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const monthEnd = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );

  // Scoped application IDs for interview count
  let interviewFilter = {
    status: "Scheduled",
    scheduledAt: { $gte: weekStart, $lte: weekEnd },
  };
  if (isInterviewer) {
    const myAppIds = await Application.find({
      interviewers: req.user._id,
      jobId: { $in: activeJobIds },
    }).distinct("_id");
    interviewFilter.applicationId = { $in: myAppIds };
  } else {
    const nonArchivedAppIds = await Application.find({
      jobId: { $in: activeJobIds },
    }).distinct("_id");
    interviewFilter.applicationId = { $in: nonArchivedAppIds };
  }

  // Last quarter = 13 weeks including current week
  const currentWeekStart = getStartOfWeek(now);
  const quarterStart = new Date(currentWeekStart);
  quarterStart.setDate(quarterStart.getDate() - 12 * 7);

  const stalledCutoff = new Date(Date.now() - STALLED_MS);

  const [
    openPositions,
    activeApplications,
    interviewsThisWeek,
    hiresThisMonth,
    stalledCount,
    stageAgg,
    jobAgg,
    weeklyApps,
  ] = await Promise.all([
    isInterviewer
      ? Application.find({
          interviewers: req.user._id,
          jobId: {
            $in: activeJobs
              .filter((j) => j.status === "Open")
              .map((j) => j._id),
          },
        })
          .distinct("jobId")
          .then((ids) => ids.length)
      : Job.countDocuments({ status: "Open", isArchived: false }),

    Application.countDocuments({
      ...appScope,
      stage: { $in: ACTIVE_STAGES },
    }),

    Interview.countDocuments(interviewFilter),

    Application.countDocuments({
      ...appScope,
      stage: "Hired",
      stageChangedAt: { $gte: monthStart, $lte: monthEnd },
    }),

    isInterviewer
      ? Promise.resolve(0)
      : Application.countDocuments({
          jobId: { $in: activeJobIds },
          stage: { $in: ACTIVE_STAGES },
          stageChangedAt: { $lt: stalledCutoff },
          $or: [
            { alertDismissedAt: null },
            { $expr: { $lt: ["$alertDismissedAt", "$stageChangedAt"] } },
          ],
        }),

    Application.aggregate([
      { $match: appScope },
      { $group: { _id: "$stage", count: { $sum: 1 } } },
    ]),

    Application.aggregate([
      { $match: appScope },
      { $group: { _id: "$jobId", count: { $sum: 1 } } },
    ]),

    Application.find({
      ...appScope,
      appliedAt: { $gte: quarterStart, $lte: now },
    })
      .select("appliedAt")
      .lean(),
  ]);

  // Format byStage preserving canonical order
  const stageCountMap = new Map(stageAgg.map((s) => [s._id, s.count]));
  const byStage = ALL_STAGES.map((stage) => ({
    stage,
    count: stageCountMap.get(stage) || 0,
  }));

  // Format byJob
  const jobMap = new Map(activeJobs.map((j) => [j._id.toString(), j]));
  const byJob = jobAgg
    .map((entry) => {
      const job = jobMap.get(entry._id.toString());
      if (!job) return null;
      return {
        jobId: entry._id,
        title: job.title,
        department: job.department,
        status: job.status,
        count: entry.count,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.count - a.count);

  // Build 13 weekly buckets over the last quarter
  const weeks = [];
  for (let i = 0; i < 13; i++) {
    const start = new Date(quarterStart);
    start.setDate(start.getDate() + i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    const label = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const count = weeklyApps.filter((a) => {
      const d = new Date(a.appliedAt);
      return d >= start && d <= end;
    }).length;

    weeks.push({
      weekLabel: label,
      weekStart: start.toISOString(),
      count,
    });
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        headline: {
          openPositions,
          activeApplications,
          interviewsThisWeek,
          hiresThisMonth,
          stalledCount,
        },
        byStage,
        byJob,
        weeklyApplications: weeks,
      },
      "Dashboard statistics fetched successfully"
    )
  );
});

export { getDashboardStats };
