/**
 * Authentication Controller
 *
 * Handles all user identity operations: registration, login, logout, profile
 * updates, and session validation. Each handler is a standalone Express route
 * controller (req, res) with no shared mutable state between requests.
 *
 * Auth flow overview:
 *  - signup/login: validate input → hash/compare password → issue JWT via cookie
 *  - logout: clear the JWT cookie (the token itself isn't invalidated server-side,
 *    so the 7-day window relies on cookie deletion; a token revocation list would
 *    be needed for stricter security)
 *  - updateProfile: expects a base64-encoded image string, uploads to Cloudinary,
 *    and stores the resulting CDN URL — keeping binary data out of MongoDB
 *  - checkAuth: a lightweight session probe; succeeds if protectRoute middleware
 *    already validated the token and attached `req.user`
 */

import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../lib/cloudinary.js";
import redis from "../lib/redis.js";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });

    if (user) return res.status(400).json({ message: "Email already exists" });

    // bcrypt salt rounds of 10 is a widely accepted balance between security and
    // CPU cost — each increment roughly doubles hashing time.
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    if (newUser) {
      // generate jwt token here
      generateToken(newUser._id, res);
      await newUser.save();

      // Invalidate the sidebar users cache so every logged-in user sees the
      // new account appear in their contact list without waiting for TTL expiry.
      await redis.del("sidebar:users");

      // Return only the fields the client needs; never include the hashed password.
      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });

    if (!user) {
      // Return the same generic message for both "user not found" and "wrong password"
      // to avoid leaking which emails are registered (user enumeration attack).
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/**
 * Logs out the user by expiring the JWT cookie immediately (maxAge: 0).
 * The JWT itself remains valid until its natural expiry, but the browser
 * discards the cookie so subsequent requests won't carry it.
 */
export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/**
 * Updates the authenticated user's profile picture.
 *
 * Expects `profilePic` in the request body as a base64 data-URI string.
 * Cloudinary's uploader accepts base64 directly, converts it to a hosted image,
 * and returns a `secure_url` (HTTPS CDN URL) that is then persisted to the DB.
 *
 * Side effect: the old Cloudinary image is NOT deleted — the old URL becomes an
 * orphaned asset. A cleanup job or deletion step would be needed to avoid
 * accumulating unused images.
 */
export const updateProfile = async (req, res) => {
  try {
    const { profilePic } = req.body;
    const userId = req.user._id;

    if (!profilePic) {
      return res.status(400).json({ message: "Profile pic is required" });
    }

    const uploadResponse = await cloudinary.uploader.upload(profilePic);
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadResponse.secure_url },
      { new: true } // return the updated document, not the pre-update version
    );

    res.status(200).json(updatedUser);
  } catch (error) {
    console.log("error in update profile:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Returns the authenticated user's document.
 * Acts as a session-check endpoint: the frontend calls this on app load to
 * rehydrate the auth store without prompting for login again.
 * All actual auth work is done by the `protectRoute` middleware upstream.
 */
export const checkAuth = (req, res) => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
