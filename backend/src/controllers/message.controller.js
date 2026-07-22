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

/**
 * Returns all users except the currently logged-in user, used to populate
 * the chat sidebar. Excludes passwords from every document for safety.
 *
 * Note: this returns ALL registered users with no pagination. For large user
 * bases this would need to be paginated or filtered (e.g. contacts only).
 */
export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    // $ne (not equal) excludes the requesting user from their own contact list.
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Fetches all messages in the conversation between the authenticated user and
 * the user specified by `:id`. The $or query retrieves messages in both
 * directions (sent and received) so the full conversation history is returned
 * in a single query.
 *
 * Messages are returned in natural insertion order (oldest first by default).
 */
export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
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
