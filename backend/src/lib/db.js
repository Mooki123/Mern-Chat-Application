/**
 * MongoDB Connection
 *
 * Provides a single `connectDB` helper that is called once at server startup.
 * Mongoose internally manages a connection pool, so this one call is sufficient
 * for the lifetime of the process — controllers access the same pool through
 * their model imports without needing a direct reference to this module.
 */

import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // Log and let the process continue. The server can still receive requests;
    // they will simply fail with a 500 until the DB becomes reachable.
    console.log("MongoDB connection error:", error);
  }
};
