/**
 * Cloudinary Client Configuration
 *
 * Initializes and exports a pre-configured Cloudinary v2 client. Centralizing
 * this here means controllers (auth, message) can import a ready-to-use client
 * without repeating the configuration or holding credentials themselves.
 *
 * `dotenv/config` is called here explicitly because this module can be imported
 * in isolation (e.g. seed scripts) before `dotenv.config()` runs in index.js.
 */

import { v2 as cloudinary } from "cloudinary";

import { config } from "dotenv";

config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
