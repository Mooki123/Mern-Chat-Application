/**
 * Chat State Store (Zustand)
 *
 * Manages all state related to the active conversation: the user list for the
 * sidebar, the currently selected chat partner, and the message history.
 *
 * Real-time message flow:
 *  - `subscribeToMessages` attaches a `newMessage` listener to the shared
 *    Socket.IO instance (owned by useAuthStore) when a conversation is opened.
 *  - Incoming messages are filtered: only messages from the currently selected
 *    user are appended to `messages`, preventing cross-conversation pollution
 *    if the user receives a message from someone other than the open chat.
 *  - `unsubscribeFromMessages` removes the listener when the conversation is
 *    closed (ChatContainer's cleanup function), preventing memory leaks and
 *    duplicate handlers on re-subscription.
 *
 * Note: this store accesses `useAuthStore.getState()` directly (not via a hook)
 * to read the socket outside of a React component. This is the recommended
 * Zustand pattern for cross-store communication.
 */

import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  // True while the other participant in the active conversation is typing.
  isTyping: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  /**
   * Sends a message to the currently selected user and optimistically appends
   * the server's response to the local `messages` array.
   *
   * The receiver is derived from `selectedUser` in store state rather than
   * passed as an argument, coupling this action to the UI selection flow.
   * `messageData` should contain at least one of `{ text, image }`.
   */
  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set({ messages: [...messages, res.data] });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  /**
   * Attaches a `newMessage` socket listener for the duration of the current
   * conversation. Must be called after `selectedUser` is set and a conversation
   * is opened (see ChatContainer's useEffect).
   *
   * The filter on `senderId` is critical: without it, a message arriving from
   * a different user while this conversation is open would incorrectly appear
   * in the wrong chat thread.
   */
  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    // Access the socket from the auth store — it's the single shared connection.
    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      const isMessageSentFromSelectedUser = newMessage.senderId === selectedUser._id;
      if (!isMessageSentFromSelectedUser) return;

      set({
        messages: [...get().messages, newMessage],
      });
    });
  },

  /**
   * Removes the `newMessage` socket listener. Called in ChatContainer's effect
   * cleanup to prevent stale closures and duplicate handlers when the selected
   * user changes or the component unmounts.
   */
  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
  },

  /**
   * Attaches `typing` and `stopTyping` socket listeners for the active
   * conversation. Filters by `senderId` so a typing event from a different
   * user doesn't bleed into the currently open chat thread.
   */
  subscribeToTyping: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;
    const socket = useAuthStore.getState().socket;

    socket.on("typing", ({ senderId }) => {
      if (senderId === selectedUser._id) set({ isTyping: true });
    });

    socket.on("stopTyping", ({ senderId }) => {
      if (senderId === selectedUser._id) set({ isTyping: false });
    });
  },

  /**
   * Removes the typing socket listeners and resets `isTyping` to false.
   * Called alongside `unsubscribeFromMessages` in ChatContainer's cleanup.
   */
  unsubscribeFromTyping: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("typing");
    socket.off("stopTyping");
    set({ isTyping: false });
  },

  setSelectedUser: (selectedUser) => set({ selectedUser }),
}));
