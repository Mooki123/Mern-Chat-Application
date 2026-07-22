/**
 * Formats a UTC date string (typically `message.createdAt`) into a short
 * 24-hour "HH:MM" time string suitable for display alongside chat messages.
 *
 * Uses the browser's locale-aware `toLocaleTimeString` so the output respects
 * the user's system timezone automatically. The "en-US" locale is fixed to keep
 * formatting consistent regardless of the OS locale setting.
 */
export function formatMessageTime(date) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
