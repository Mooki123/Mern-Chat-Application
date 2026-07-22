/**
 * Message Model
 *
 * Represents a single message exchanged between two users in a direct (1-to-1)
 * conversation. Messages are fetched bidirectionally (see getMessages in
 * message.controller.js), so there is no separate "conversation" or "thread"
 * document — the pair of (senderId, receiverId) implicitly defines a conversation.
 *
 * `text` and `image` are both optional at the schema level, allowing either
 * text-only, image-only, or mixed messages. Business-level validation (ensuring
 * at least one is present) is left to the controller layer.
 *
 * `image` stores a Cloudinary CDN URL string (not the raw base64 payload) —
 * the upload happens in the controller before the document is saved.
 *
 * `timestamps: true` adds `createdAt`, which is used to display message timestamps
 * in the chat UI and implicitly orders messages when sorted by insertion order.
 */

import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Plain text content of the message. Optional if an image is provided.
    text: {
      type: String,
    },
    // Cloudinary CDN URL of the attached image. Optional if text is provided.
    image: {
      type: String,
    },
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
