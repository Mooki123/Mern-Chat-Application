/**
 * App Root
 *
 * Top-level component responsible for:
 *  - Triggering session validation on mount (`checkAuth`) to rehydrate the
 *    auth store from the JWT cookie without requiring re-login on page refresh
 *  - Applying the active DaisyUI theme via `data-theme` on the wrapper div
 *  - Declarative route protection: unauthenticated users are redirected to
 *    /login; authenticated users are redirected away from /signup and /login
 *  - Mounting the global <Toaster> so all stores can fire toasts from anywhere
 *
 * The `isCheckingAuth && !authUser` guard renders a full-screen spinner while
 * the initial session check is in flight. Without this, users would see a flash
 * of the /login redirect before the JWT validation completes.
 *
 * Note: `console.log({ onlineUsers })` and `console.log({ authUser })` are
 * development debug logs; they should be removed before production.
 */

import Navbar from "./components/Navbar";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useThemeStore } from "./store/useThemeStore";
import { useEffect } from "react";

import { Loader } from "lucide-react";
import { Toaster } from "react-hot-toast";

const App = () => {
  const { authUser, checkAuth, isCheckingAuth, onlineUsers } = useAuthStore();
  const { theme } = useThemeStore();

  console.log({ onlineUsers });

  // Run once on mount to validate any existing JWT cookie and restore the session.
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  console.log({ authUser });

  // Block rendering until we know whether the user is authenticated.
  if (isCheckingAuth && !authUser)
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader className="size-10 animate-spin" />
      </div>
    );

  return (
    // `data-theme` drives DaisyUI's CSS variable injection for the entire tree.
    <div data-theme={theme}>
      <Navbar />

      <Routes>
        {/* Protected routes redirect to /login if unauthenticated */}
        <Route path="/" element={authUser ? <HomePage /> : <Navigate to="/login" />} />
        {/* Auth routes redirect to home if already logged in */}
        <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to="/" />} />
        <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" />} />
        {/* Settings is intentionally public — theme selection works without a session */}
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" />} />
      </Routes>

      <Toaster />
    </div>
  );
};
export default App;
