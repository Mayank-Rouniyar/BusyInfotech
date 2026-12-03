import { Router } from "express";
import {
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
} from "../controllers/application.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";
import { checkApplicationAccess } from "../middlewares/applicationAccess.middleware.js";

const router = Router();

router.use(verifyJWT);

// Static paths before :id
router.get("/export-csv", exportApplicationsCsv);
router.get("/alerts/stalled", authorizeRoles("recruiter"), getStalledAlerts);
router.post("/bulk-advance", authorizeRoles("recruiter"), bulkAdvanceApplications);
router.post("/bulk-reject", authorizeRoles("recruiter"), bulkRejectApplications);

// List & create
router.get("/", getApplications);
router.post("/", authorizeRoles("recruiter"), createApplication);

// Single application & actions
router.get("/:id", checkApplicationAccess, getApplicationById);
router.patch("/:id", authorizeRoles("recruiter"), updateApplication);
router.patch("/:id/stage", authorizeRoles("recruiter"), changeApplicationStage);
router.patch("/:id/reject", authorizeRoles("recruiter"), rejectApplication);
router.patch("/:id/reinstate", authorizeRoles("recruiter"), reinstateApplication);
router.patch(
  "/:id/interviewers",
  authorizeRoles("recruiter"),
  assignInterviewers
);
router.patch(
  "/:id/dismiss-alert",
  authorizeRoles("recruiter"),
  dismissStalledAlert
);
router.post("/:id/feedback", checkApplicationAccess, addFeedback);

export default router;
