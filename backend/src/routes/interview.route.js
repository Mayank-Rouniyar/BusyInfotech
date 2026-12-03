import { Router } from "express";
import {
  scheduleInterview,
  getInterviews,
  updateInterview,
} from "../controllers/interview.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(verifyJWT);

router.get("/", getInterviews);
router.post("/", authorizeRoles("recruiter"), scheduleInterview);
router.patch("/:id", authorizeRoles("recruiter"), updateInterview);

export default router;
