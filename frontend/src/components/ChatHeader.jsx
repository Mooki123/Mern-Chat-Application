/**
 * ChatHeader
 *
 * Displays the selected chat partner's name, avatar, and live online status
 * at the top of the conversation panel. Also provides a close button that
 * clears `selectedUser` in the chat store, returning the homepage to the
 * "no chat selected" state.
 *
 * Online status is derived from the `onlineUsers` array in the auth store
 * (kept up to date by Socket.IO broadcasts), so it reflects real-time presence
 * without any additional polling.
 */

import { X } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();

  return (
    <div className="p-2.5 border-b border-base-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <img src={selectedUser.profilePic || "/avatar.png"} alt={selectedUser.fullName} />
            </div>
          </div>

          {/* User info */}
          <div>
            <h3 className="font-medium">{selectedUser.fullName}</h3>
            <p className="text-sm text-base-content/70">
              {onlineUsers.includes(selectedUser._id) ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {/* Close button — sets selectedUser to null, switching the view back to NoChatSelected */}
        <button onClick={() => setSelectedUser(null)}>
          <X />
        </button>
      </div>
    </div>
  );
};
export default ChatHeader;
