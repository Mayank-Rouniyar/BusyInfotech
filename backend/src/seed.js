import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

import mongoose from "mongoose";
import connectDB from "./db/index.js";
import { User } from "./models/user.model.js";
import { Job } from "./models/job.model.js";
import { Application } from "./models/application.model.js";
import { ApplicationEvent } from "./models/applicationEvent.model.js";
import { Interview } from "./models/interview.model.js";

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const daysFromNow = (days, hour = 11) => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const seed = async () => {
  await connectDB();

  const shouldReset = process.argv.includes("--reset");
  const existingUsers = await User.countDocuments();

  if (existingUsers > 0 && !shouldReset) {
    console.log("Database already has users. Run with --reset to re-seed.");
    await mongoose.disconnect();
    process.exit(0);
  }

  if (shouldReset) {
    await Promise.all([
      Interview.deleteMany({}),
      ApplicationEvent.collection.deleteMany({}),
      Application.deleteMany({}),
      Job.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log("Cleared existing collections.");
  }

  // 1. Users
  const recruiter = await User.create({
    name: "Priya Sharma",
    email: "recruiter@ats.local",
    password: "Recruiter@123",
    role: "recruiter",
  });

  const interviewer1 = await User.create({
    name: "Alex Rivera",
    email: "interviewer1@ats.local",
    password: "Interviewer@123",
    role: "interviewer",
  });

  const interviewer2 = await User.create({
    name: "Jordan Lee",
    email: "interviewer2@ats.local",
    password: "Interviewer@123",
    role: "interviewer",
  });

  // 2. Jobs
  const engJob = await Job.create({
    title: "Senior Full-Stack Engineer",
    department: "Engineering",
    description:
      "Build and scale our core MERN hiring platform, APIs, and real-time analytics.",
    status: "Open",
    createdBy: recruiter._id,
  });

  const salesJob = await Job.create({
    title: "Account Executive",
    department: "Sales",
    description:
      "Own mid-market outbound and inbound sales cycles from discovery to close.",
    status: "Open",
    createdBy: recruiter._id,
  });

  const supportJob = await Job.create({
    title: "Customer Support Specialist",
    department: "Support",
    description:
      "Deliver fast, empathetic technical support and help customers succeed.",
    status: "Open",
    createdBy: recruiter._id,
  });

  const designJob = await Job.create({
    title: "Product Designer",
    department: "Design",
    description: "Lead end-to-end UX research and UI systems.",
    status: "Closed",
    createdBy: recruiter._id,
  });

  const archivedJob = await Job.create({
    title: "Legacy QA Analyst",
    department: "Engineering",
    description: "Manual regression testing role (archived).",
    status: "Closed",
    isArchived: true,
    createdBy: recruiter._id,
  });

  // 3. Applications across stages, weeks, and stalled states
  const appDefs = [
    {
      candidateName: "Aarav Mehta",
      email: "aarav.mehta@example.com",
      source: "LinkedIn",
      notes: "Strong Node.js and React portfolio.",
      jobId: engJob._id,
      stage: "Interview",
      interviewers: [interviewer1._id, interviewer2._id],
      appliedAt: daysAgo(22),
      stageChangedAt: daysAgo(15), // STALLED > 10 days
    },
    {
      candidateName: "Maya Lin",
      email: "maya.lin@example.com",
      source: "Referral",
      notes: "Referred by staff engineer.",
      jobId: engJob._id,
      stage: "Offer",
      interviewers: [interviewer1._id],
      appliedAt: daysAgo(35),
      stageChangedAt: daysAgo(2),
    },
    {
      candidateName: "Liam O'Connor",
      email: "liam.oconnor@example.com",
      source: "Company Site",
      notes: "5 years SaaS AE experience.",
      jobId: salesJob._id,
      stage: "Screening",
      interviewers: [interviewer2._id],
      appliedAt: daysAgo(18),
      stageChangedAt: daysAgo(12), // STALLED > 10 days
    },
    {
      candidateName: "Sofia Rossi",
      email: "sofia.rossi@example.com",
      source: "LinkedIn",
      notes: "Consistent quota attainment.",
      jobId: salesJob._id,
      stage: "Hired",
      interviewers: [interviewer2._id],
      appliedAt: daysAgo(45),
      stageChangedAt: daysAgo(1), // Hired this month
    },
    {
      candidateName: "Noah Kim",
      email: "noah.kim@example.com",
      source: "Job Board",
      notes: "Great communication skills.",
      jobId: supportJob._id,
      stage: "Applied",
      interviewers: [],
      appliedAt: daysAgo(3),
      stageChangedAt: daysAgo(3),
    },
    {
      candidateName: "Zara Patel",
      email: "zara.patel@example.com",
      source: "Referral",
      notes: "B2B support lead background.",
      jobId: supportJob._id,
      stage: "Interview",
      interviewers: [interviewer1._id],
      appliedAt: daysAgo(10),
      stageChangedAt: daysAgo(4),
    },
    {
      candidateName: "Ethan Brooks",
      email: "ethan.brooks@example.com",
      source: "LinkedIn",
      notes: "Did not pass system design round.",
      jobId: engJob._id,
      stage: "Rejected",
      previousStage: "Interview",
      interviewers: [interviewer1._id],
      appliedAt: daysAgo(55),
      stageChangedAt: daysAgo(25),
    },
    {
      candidateName: "Chloe Dupont",
      email: "chloe.dupont@example.com",
      source: "Company Site",
      notes: "Design systems specialist.",
      jobId: designJob._id,
      stage: "Hired",
      interviewers: [interviewer2._id],
      appliedAt: daysAgo(70),
      stageChangedAt: daysAgo(40),
    },
    {
      candidateName: "Lucas Silva",
      email: "lucas.silva@example.com",
      source: "Agency",
      notes: "Applied to archived role.",
      jobId: archivedJob._id,
      stage: "Screening",
      interviewers: [],
      appliedAt: daysAgo(60),
      stageChangedAt: daysAgo(50),
    },
  ];

  const createdApps = [];
  for (const def of appDefs) {
    const app = await Application.create({
      ...def,
      createdBy: recruiter._id,
    });
    createdApps.push(app);

    // Build realistic immutable timeline
    await ApplicationEvent.create({
      applicationId: app._id,
      type: "APPLICATION_CREATED",
      oldStage: null,
      newStage: "Applied",
      message: "Application submitted",
      performedBy: recruiter._id,
      createdAt: def.appliedAt,
    });

    const stagesOrder = ["Applied", "Screening", "Interview", "Offer", "Hired"];
    const targetStage =
      def.stage === "Rejected" ? def.previousStage : def.stage;
    const targetIdx = stagesOrder.indexOf(targetStage);

    for (let i = 0; i < targetIdx; i++) {
      await ApplicationEvent.create({
        applicationId: app._id,
        type: "STAGE_CHANGED",
        oldStage: stagesOrder[i],
        newStage: stagesOrder[i + 1],
        message: `Advanced from ${stagesOrder[i]} to ${stagesOrder[i + 1]}`,
        performedBy: recruiter._id,
        createdAt: new Date(
          def.appliedAt.getTime() + (i + 1) * 2 * 24 * 60 * 60 * 1000
        ),
      });
    }

    if (def.stage === "Rejected") {
      await ApplicationEvent.create({
        applicationId: app._id,
        type: "REJECTED",
        oldStage: def.previousStage,
        newStage: "Rejected",
        message: "Did not meet bar on technical depth",
        performedBy: recruiter._id,
        createdAt: def.stageChangedAt,
      });
    }
  }

  // Add sample feedback on Aarav Mehta & Zara Patel
  await ApplicationEvent.create({
    applicationId: createdApps[0]._id,
    type: "FEEDBACK_ADDED",
    message:
      "Strong React state management and clean API design. Recommend moving forward once availability is confirmed.",
    performedBy: interviewer1._id,
  });

  await ApplicationEvent.create({
    applicationId: createdApps[5]._id,
    type: "FEEDBACK_ADDED",
    message: "Clear communicator, handled escalation roleplay very well.",
    performedBy: interviewer1._id,
  });

  // 4. Interviews scheduled this week
  await Interview.create({
    applicationId: createdApps[0]._id,
    scheduledAt: daysFromNow(1, 14),
    status: "Scheduled",
    notes: "Final architecture round with Alex and Jordan",
    createdBy: recruiter._id,
  });

  await Interview.create({
    applicationId: createdApps[5]._id,
    scheduledAt: daysFromNow(2, 11),
    status: "Scheduled",
    notes: "Customer empathy & troubleshooting panel",
    createdBy: recruiter._id,
  });

  console.log("Seed completed successfully!");
  console.log("Recruiter: recruiter@ats.local / Recruiter@123");
  console.log("Interviewer 1: interviewer1@ats.local / Interviewer@123");
  console.log("Interviewer 2: interviewer2@ats.local / Interviewer@123");

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
