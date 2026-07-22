/**
 * User Model
 *
 * Defines the MongoDB schema for application users. This is the central identity
 * document referenced by Message (as senderId/receiverId) and by the auth middleware
 * (via `req.user`).
 *
 * `profilePic` stores a Cloudinary URL string. An empty string default means the
 * client can always render a fallback avatar without a null check.
 *
 * `timestamps: true` adds `createdAt` and `updatedAt` fields automatically, useful
 * for auditing and sorting user lists.
 *
 * Note: the password field has a minlength of 6 enforced at the schema level as a
 * secondary safety net; the primary validation happens in the auth controller before
 * hashing so that a clearer error message can be returned early.
 */

import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    // Stores the Cloudinary CDN URL of the uploaded avatar image.
    // Empty string (not null) so the UI can safely use it as an <img src> fallback.
    profilePic: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
