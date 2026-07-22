/**
 * Auth Routes
 *
 * Maps HTTP endpoints to auth controller handlers. Public routes (signup, login,
 * logout) are accessible without a valid session. Protected routes require the
 * `protectRoute` middleware, which validates the JWT cookie and attaches the user
 * to `req.user` before the controller runs.
 *
 * Route summary:
 *  POST /api/auth/signup        — Register a new user
 *  POST /api/auth/login         — Authenticate and receive a session cookie
 *  POST /api/auth/logout        — Clear the session cookie
 *  PUT  /api/auth/update-profile — Upload a new profile picture (auth required)
 *  GET  /api/auth/check         — Validate the current session (auth required)
 */

import express from "express";
import { checkAuth, login, logout, signup, updateProfile } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);

export default router;
