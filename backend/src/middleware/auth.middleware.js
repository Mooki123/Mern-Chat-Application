/**
 * Authentication Middleware
 *
 * Acts as a guard for protected Express routes. Verifies the JWT stored in the
 * `jwt` cookie, retrieves the corresponding user from MongoDB, and attaches the
 * user document to `req.user` so downstream route handlers don't need to re-fetch it.
 *
 * This follows the standard Express middleware pattern: on success it calls
 * `next()` to pass control to the route handler; on any failure it sends an
 * error response and does NOT call `next()`, short-circuiting the chain.
 */

import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

/**
 * Express middleware that enforces authentication on a route.
 *
 * Assumptions:
 *  - The JWT cookie name is always "jwt" (must match the name set in utils.js).
 *  - The JWT payload contains a `userId` field (set by generateToken in utils.js).
 *  - The password field is excluded from `req.user` via `.select("-password")` to
 *    prevent it from leaking into response bodies that blindly return `req.user`.
 */
export const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.jwt;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized - No Token Provided" });
    }

    // jwt.verify throws if the token is expired or the signature is invalid,
    // so the explicit `if (!decoded)` check below is a belt-and-suspenders guard.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded) {
      return res.status(401).json({ message: "Unauthorized - Invalid Token" });
    }

    // Fetch the full user to ensure the account still exists. A valid JWT for a
    // deleted user would otherwise pass the token check and reach the controller.
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = user;

    next();
  } catch (error) {
    console.log("Error in protectRoute middleware: ", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
