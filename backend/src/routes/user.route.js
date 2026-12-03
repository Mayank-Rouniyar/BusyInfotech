
import { Router } from "express";

import {
    registerUser,
    refreshAccessToken,
    loginUser,
    logoutuser,
    getCurrentUser,
    getAllUser
} from "../controllers/user.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";

const router = Router();

// Public routes
router.post("/login", loginUser);
router.post("/refresh-token", refreshAccessToken);

// Recruiter-only route
router.post(
    "/register",
    verifyJWT,
    authorizeRoles("recruiter"),
    registerUser
);

// Protected routes
router.post("/logout", logoutuser);
router.get("/current-user", verifyJWT, getCurrentUser);

// Recruiter-only route
router.get(
    "/all-users",
    verifyJWT,
    authorizeRoles("recruiter"),
    getAllUser
);

export default router;
