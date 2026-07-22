/**
 * Axios Instance
 *
 * A pre-configured Axios client shared across all store modules. Centralizing
 * this prevents each store from hardcoding the base URL or re-implementing
 * credentials handling.
 *
 * `baseURL` switches between the Vite dev server proxy target (port 5001) and
 * the same-origin `/api` path used in production, where the Express server
 * serves both the API and the compiled React client.
 *
 * `withCredentials: true` is required so the browser includes the JWT cookie
 * on every request, even during development when the frontend (port 5173) and
 * backend (port 5001) run on different ports (cross-origin).
 */

import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.MODE === "development" ? "http://localhost:5001/api" : "/api",
  withCredentials: true,
});
