/**
 * Server Entry Point
 *
 * Bootstraps the Express application by registering global middleware, mounting
 * API route groups, and starting the HTTP server. In production, this file also
 * serves the compiled React client as a static SPA so both the API and the UI
 * are hosted from a single origin, eliminating CORS concerns at runtime.
 *
 * Architecture note: the Express `app` and the underlying `http.Server` are
 * created inside `lib/socket.js` so that Socket.IO can share the same TCP port
 * as the REST API. This file simply imports those already-constructed instances
 * and attaches the remaining Express middleware/routes to them.
 */

import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import path from "path";

import { connectDB } from "./lib/db.js";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { app, server } from "./lib/socket.js";

dotenv.config();

const PORT = process.env.PORT;
const __dirname = path.resolve();

app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(
  cors({
    // Allow only the Vite dev server in development. In production the API and
    // client share the same origin so CORS is irrelevant, but this config is
    // still applied (harmlessly) when NODE_ENV is "production".
    origin: "http://localhost:5173",
    credentials: true, // required so the browser sends the JWT cookie cross-origin during dev
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

// Serve the compiled React SPA in production. The wildcard catch-all ensures
// that client-side routes (e.g. /login, /chat/:id) are handled by React Router
// rather than falling through to a 404 from Express.
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

// Connect to MongoDB after the server starts listening so that a DB connection
// failure doesn't silently prevent the process from binding to the port.
server.listen(PORT, () => {
  console.log("server is running on PORT:" + PORT);
  connectDB();
});
