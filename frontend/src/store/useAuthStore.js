/**
 * Auth & Socket State Store (Zustand)
 *
 * The single source of truth for the authenticated user and the global Socket.IO
 * connection. It is consumed by virtually every part of the app, making it the
 * top-level store in the dependency hierarchy.
 *
 * Key responsibilities:
 *  - Session management: signup, login, logout, checkAuth (on app mount)
 *  - Profile updates
 *  - Socket lifecycle: one persistent socket is opened on login/signup and closed
 *    on logout; the socket is stored in state so child stores (useChatStore) can
 *    access it via `useAuthStore.getState().socket`
 *  - Online presence: listens to the server's `getOnlineUsers` broadcast and
 *    stores the resulting array so any component can check presence status
 *
 * Socket connection flow:
 *  checkAuth / login / signup → connectSocket() → opens socket with userId query param
 *  logout → disconnectSocket() → gracefully closes the socket
 */

import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

// In production, the socket connects to the same origin (relative "/").
// In development, it targets the backend port directly because Vite runs on a
// different port and the socket handshake is not proxied through Vite.
const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:5001" : "/";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  // Starts as `true` so the app shows a loading spinner before the first
  // checkAuth call resolves, preventing a flash of the login page for
  // already-authenticated users.
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  /**
   * Validates the existing session on app mount by hitting GET /auth/check.
   * If the JWT cookie is valid, the user document is stored and the socket is
   * connected. If not (expired or missing), authUser stays null and the router
   * redirects to /login.
   *
   * Always sets `isCheckingAuth: false` in the finally block so the loading
   * spinner is always dismissed, even on network errors.
   */
  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in checkAuth:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      toast.success("Account created successfully");
      get().connectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      toast.success("Logged in successfully");

      get().connectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      set({ authUser: null });
      toast.success("Logged out successfully");
      get().disconnectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response.data.message);
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  /**
   * Opens a Socket.IO connection for the authenticated user, if one isn't
   * already active. The guard (`socket?.connected`) prevents duplicate sockets
   * from being created if connectSocket is called multiple times (e.g. on a
   * hot reload or double mount in Strict Mode).
   *
   * The userId is sent as a handshake query param so the server can register
   * the socket in its userSocketMap without a separate auth event.
   */
  connectSocket: () => {
    const { authUser } = get();
    if (!authUser || get().socket?.connected) return;

    const socket = io(BASE_URL, {
      query: {
        userId: authUser._id,
      },
    });
    socket.connect();

    set({ socket: socket });

    // Keep the onlineUsers array in sync with server-broadcasted presence updates.
    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });
  },

  disconnectSocket: () => {
    if (get().socket?.connected) get().socket.disconnect();
  },
}));
