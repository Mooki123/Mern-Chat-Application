/**
 * Socket.IO Setup & Online Presence Management
 *
 * This module is the single source of truth for real-time communication. It:
 *  1. Creates the Express app and the underlying Node.js HTTP server so both
 *     REST and WebSocket traffic share a single port.
 *  2. Attaches a Socket.IO server to that HTTP server.
 *  3. Maintains an in-memory map of { userId → socketId } to track which users
 *     are currently online and to allow targeted message delivery.
 *
 * The `app` and `server` instances are exported and consumed by `index.js`,
 * which registers the remaining Express middleware and starts listening.
 * The `io` instance is exported so controllers (e.g. message.controller.js)
 * can emit events directly to individual sockets without going through this file.
 *
 * Limitation: `userSocketMap` is an in-memory object, so online presence state
 * is lost on server restart and won't work correctly across multiple Node.js
 * processes/replicas. A Redis adapter would be needed for horizontal scaling.
 */

import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
  },
});

/**
 * Looks up the active Socket.IO socket ID for a given user.
 * Returns `undefined` if the user is offline or not connected to this server.
 * Used by `sendMessage` to decide whether to emit a real-time event.
 */
export function getReceiverSocketId(userId) {
  return userSocketMap[userId];
}

// In-memory presence registry. Keys are MongoDB user IDs (strings);
// values are the corresponding Socket.IO socket IDs for the active connection.
const userSocketMap = {}; // {userId: socketId}

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  // The client passes its userId as a query param during the handshake
  // (see frontend useSocketStore). This is a lightweight alternative to
  // re-authenticating over the socket; the REST JWT already verified identity.
  const userId = socket.handshake.query.userId;
  if (userId) userSocketMap[userId] = socket.id;

  // Broadcast the updated online user list to every connected client so the
  // sidebar presence indicators stay in sync without polling.
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    delete userSocketMap[userId];
    // Re-broadcast so all clients immediately reflect the user going offline.
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });

  // --- Typing Indicators ---
  // Forward the "typing" signal only to the receiver's socket so that only the
  // person being typed to sees the indicator — not every connected client.
  socket.on("typing", ({ receiverId }) => {
    const receiverSocketId = userSocketMap[receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing", { senderId: userId });
    }
  });

  // Mirror of the above: tells the receiver to hide the typing bubble.
  socket.on("stopTyping", ({ receiverId }) => {
    const receiverSocketId = userSocketMap[receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("stopTyping", { senderId: userId });
    }
  });
});

export { io, app, server };
