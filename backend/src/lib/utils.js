/**
 * JWT Token Generator
 *
 * Centralizes JWT creation and the secure cookie delivery pattern so that
 * every auth flow (signup, login) issues tokens consistently. Keeping this
 * logic out of the controllers avoids duplication and makes it easy to update
 * security settings (e.g. expiry, cookie flags) in one place.
 */

import jwt from "jsonwebtoken";

/**
 * Signs a JWT for `userId` and writes it as an HTTP-only cookie on the response.
 *
 * Cookie-based delivery is intentional: it prevents client-side JavaScript from
 * reading the token (XSS mitigation) and automatically includes it on every
 * same-origin request (no manual Authorization header management in the client).
 *
 * The token is also returned for callers that need the raw string value,
 * though the primary delivery mechanism is the cookie.
 *
 * Security flags:
 *  - `httpOnly`  — token is inaccessible to document.cookie / XSS scripts
 *  - `sameSite: "strict"` — browser won't send the cookie on cross-site requests (CSRF protection)
 *  - `secure`    — cookie is sent over HTTPS only; disabled in development for localhost
 */
export const generateToken = (userId, res) => {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("jwt", token, {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds (matches JWT expiry)
    httpOnly: true, // prevent XSS attacks cross-site scripting attacks
    sameSite: "strict", // CSRF attacks cross-site request forgery attacks
    secure: process.env.NODE_ENV !== "development",
  });

  return token;
};
