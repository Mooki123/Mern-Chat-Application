/**
 * Rate Limiter Middleware — sendMessage
 *
 * Protects the POST /messages/send/:id route from spam by enforcing a
 * fixed-window request limit per user using Redis.
 *
 * Algorithm (Fixed Window Counter):
 *  1. On each request, atomically increment a per-user counter key in Redis.
 *  2. If the counter was just created (count === 1), set its TTL to WINDOW_SECONDS.
 *     Redis will automatically delete the key when the window expires.
 *  3. If the counter exceeds MAX_REQUESTS, reject with HTTP 429.
 *  4. Otherwise, call next() to continue to the controller.
 *
 * Fail-open design: if Redis is unreachable, the catch block calls next()
 * so that messaging continues to work even if rate limiting is temporarily
 * unavailable. This is the correct trade-off for a real-time chat feature.
 *
 * Prerequisite: protectRoute middleware must run before this middleware
 * so that req.user is populated and we can key the counter to the user's ID.
 */

import redis from "../lib/redis.js";

// Configurable limits — adjust to taste
const WINDOW_SECONDS = 10; // length of the rate limit window
const MAX_REQUESTS = 20; // max messages allowed per user per window

export const rateLimitSendMessage = async (req, res, next) => {
    try {
        const userId = req.user._id.toString();
        const key = `ratelimit:sendMsg:${userId}`;

        // INCR is atomic — safe even under concurrent requests from the same user.
        const count = await redis.incr(key);

        // Set TTL only on the very first increment so the window is anchored to
        // the first request. Subsequent INCRs leave the existing TTL untouched.
        if (count === 1) {
            await redis.expire(key, WINDOW_SECONDS);
        }

        if (count > MAX_REQUESTS) {
            return res.status(429).json({
                message: `Rate limit exceeded. Max ${MAX_REQUESTS} messages per ${WINDOW_SECONDS} seconds.`,
            });
        }

        next();
    } catch (error) {
        // Fail open: don't block users if Redis is temporarily unavailable.
        console.error("Rate limiter error (failing open):", error.message);
        next();
    }
};
