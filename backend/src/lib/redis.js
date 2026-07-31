/**
 * Redis Client
 *
 * Creates and exports a single ioredis client instance for the entire
 * process lifetime — the same pattern as db.js for MongoDB. ioredis connects
 * lazily on first command, so no explicit connect call is needed here.
 *
 * All other modules (controllers, middleware) import this singleton; they
 * should never create their own Redis connections.
 */

import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL);

redis.on("connect", () => console.log("Redis connected"));
redis.on("error", (err) => console.error("Redis error:", err.message));

export default redis;
