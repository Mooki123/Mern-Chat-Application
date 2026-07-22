/**
 * Theme Persistence Store (Zustand)
 *
 * A minimal store that persists the user's chosen DaisyUI theme across sessions
 * using localStorage. The theme string is written to the `data-theme` attribute
 * on the root element in App.jsx, which DaisyUI uses to switch its CSS variables.
 *
 * localStorage is read synchronously at store initialization so the correct theme
 * is available before the first render, avoiding a flash of the default theme.
 * Falls back to "coffee" if no preference has been saved.
 */

import { create } from "zustand";

export const useThemeStore = create((set) => ({
  theme: localStorage.getItem("chat-theme") || "coffee",
  setTheme: (theme) => {
    localStorage.setItem("chat-theme", theme); // persist across sessions
    set({ theme });
  },
}));
