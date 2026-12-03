import { Router } from "express";
import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  archiveJob,
  restoreJob,
} from "../controllers/job.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(verifyJWT);

router.get("/", getJobs);
router.get("/:id", getJobById);

router.post("/", authorizeRoles("recruiter"), createJob);
router.patch("/:id", authorizeRoles("recruiter"), updateJob);
router.patch("/:id/archive", authorizeRoles("recruiter"), archiveJob);
router.patch("/:id/restore", authorizeRoles("recruiter"), restoreJob);

export default router;
