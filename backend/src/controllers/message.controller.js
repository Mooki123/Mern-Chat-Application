/**
 * Message Controller
 *
 * Handles all messaging operations for 1-to-1 conversations:
 *  - Listing users available to chat (sidebar population)
 *  - Fetching the full message history between two users
 *  - Sending a new message, with optional image upload, and real-time delivery
 *
 * Real-time delivery flow (sendMessage):
 *  1. Message is persisted to MongoDB first (source of truth).
 *  2. If the receiver has an active Socket.IO connection, the message document
 *     is emitted directly to their socket — no polling needed.
 *  3. The REST response returns the same document so the sender's UI updates
 *     regardless of whether the receiver is online.
 *
 * All routes are protected by `protectRoute` middleware, so `req.user` is
 * guaranteed to be a valid, populated user document.
 */

import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";
import redis from "../lib/redis.js";

/**
 * Returns all users except the currently logged-in user, used to populate
 * the chat sidebar. Excludes passwords from every document for safety.
 *
 * Cache-aside pattern (Redis):
 *  - The full user list (all users, passwords excluded) is stored in Redis
 *    under the key `sidebar:users` with a 30-minute TTL.
 *  - On a cache HIT, the requester is filtered out of the cached array in
 *    memory — far cheaper than a DB round-trip.
 *  - On a cache MISS (first request or after TTL expiry), MongoDB is queried
 *    and the result is written to Redis for subsequent requests.
 *  - The cache is also explicitly invalidated (deleted) whenever a new user
 *    signs up, so the new user appears in everyone's sidebar almost immediately
 *    rather than waiting for the TTL to expire.
 *
 * Note: this returns ALL registered users with no pagination. For large user
 * bases this would need to be paginated or filtered (e.g. contacts only).
 */

// Cache key and TTL constants
const SIDEBAR_CACHE_KEY = "sidebar:users";
const SIDEBAR_TTL = 1800; // 30 minutes in seconds

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    // --- 1. Check Redis cache first ---
    const cached = await redis.get(SIDEBAR_CACHE_KEY);
    if (cached) {
      console.log("[Cache HIT] sidebar:users");
      const allUsers = JSON.parse(cached);
      // Filter out the requesting user client-side (in memory) — fast & avoids
      // maintaining per-user cache keys.
      const filteredUsers = allUsers.filter(
        (u) => u._id.toString() !== loggedInUserId.toString()
      );
      return res.status(200).json(filteredUsers);
    }

    // --- 2. Cache MISS — query MongoDB and populate cache ---
    console.log("[Cache MISS] sidebar:users — querying MongoDB");

    // Fetch ALL users (no exclusion) so one cache entry serves every requester.
    const allUsers = await User.find({}).select("-password");
    await redis.setex(SIDEBAR_CACHE_KEY, SIDEBAR_TTL, JSON.stringify(allUsers));

    // Exclude the requesting user before responding.
    const filteredUsers = allUsers.filter(
      (u) => u._id.toString() !== loggedInUserId.toString()
    );

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Fetches a paginated page of messages in the conversation between the
 * authenticated user and the user specified by `:id`.
 *
 * Cursor-based pagination:
 *  - On first load, no `cursor` is passed. The query returns the 50 most
 *    recent messages, sorted descending by `_id`.
 *  - On subsequent loads, the client passes `?cursor=<oldest _id currently
 *    visible>`. The `$lt` filter restricts results to documents older than
 *    the cursor, giving us the previous page without relying on skip/offset
 *    (which degrades to O(n) at scale).
 *  - Results are reversed before sending so the client always receives
 *    messages in chronological (oldest-first) order.
 *  - `hasMore` is true when the DB returned a full page of 50, signalling
 *    that another page likely exists. When fewer than 50 are returned the
 *    client knows it has reached the beginning of history.
 *
 * Response shape: { messages: Message[], hasMore: boolean }
 */
const PAGE_SIZE = 50;

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const { cursor } = req.query; // optional ObjectId string
    const myId = req.user._id;

    // Base filter: messages belonging to this conversation (both directions).
    const conversationFilter = {
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    };

    // If a cursor is supplied, restrict to messages older than it.
    // MongoDB ObjectIds are time-ordered, so a simple $lt comparison is
    // equivalent to "messages sent before this one".
    const cursorFilter = cursor
      ? { _id: { $lt: cursor } }
      : {};

    const rawMessages = await Message.find({
      ...conversationFilter,
      ...cursorFilter,
    })
      .sort({ _id: -1 }) // newest first so LIMIT cuts off old messages
      .limit(PAGE_SIZE);

    // Reverse to restore chronological (oldest-first) order for the client.
    const messages = rawMessages.reverse();

    const hasMore = rawMessages.length === PAGE_SIZE;

    res.status(200).json({ messages, hasMore });
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Creates and delivers a new message to the specified receiver.
 *
 * If `image` is provided in the body (as a base64 data-URI), it is uploaded to
 * Cloudinary before saving; the document stores only the resulting CDN URL, not
 * the raw binary. Either `text` or `image` (or both) can be present — the schema
 * makes both optional, but the client should enforce that at least one is sent.
 *
 * After saving, the controller attempts real-time delivery via Socket.IO:
 *  - If the receiver is online, the message is pushed directly to their socket.
 *  - If offline, the message is only in the DB; they'll receive it via
 *    `getMessages` when they next open the conversation (no push/notification system).
 */
export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();

    // Attempt real-time delivery. `getReceiverSocketId` returns undefined if the
    // user is offline, in which case we skip the emit and rely on DB persistence.
    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
