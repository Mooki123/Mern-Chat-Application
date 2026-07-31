/**
 * Message Routes
 *
 * All routes here are protected — a valid JWT cookie is required on every call.
 * `protectRoute` middleware validates the token and populates `req.user` before
 * any controller runs.
 *
 * Route summary:
 *  GET  /api/messages/users     — List all users available for 1-to-1 chat (sidebar)
 *  GET  /api/messages/:id       — Fetch full message history with user :id
 *  POST /api/messages/send/:id  — Send a message (text and/or image) to user :id
 */

import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar, sendMessage } from "../controllers/message.controller.js";
import { rateLimitSendMessage } from "../middleware/rateLimiter.middleware.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/:id", protectRoute, getMessages);

// rateLimitSendMessage runs after protectRoute (needs req.user) and before
// sendMessage so spam requests are blocked before touching MongoDB or Cloudinary.
router.post("/send/:id", protectRoute, rateLimitSendMessage, sendMessage);

export default router;
