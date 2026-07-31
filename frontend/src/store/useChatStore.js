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

  // --- Pagination state ---
  // Whether the server indicated more (older) messages exist beyond what's loaded.
  hasMore: false,
  // True while an older-page fetch is in flight; suppresses the auto-scroll-to-bottom.
  isLoadingMore: false,
  // The _id of the oldest message currently loaded — used as the cursor for
  // the next "load more" request.
  oldestMessageId: null,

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

  /**
   * Fetches the initial (most recent) page of messages for a conversation.
   * Resets all pagination state so a fresh conversation always starts clean.
   * The backend returns `{ messages, hasMore }` — we seed `oldestMessageId`
   * from the first element of the returned array (chronological order means
   * index 0 is the oldest message in this page).
   */
  getMessages: async (userId) => {
    set({ isMessagesLoading: true, isLoadingMore: false });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      const { messages, hasMore } = res.data;
      set({
        messages,
        hasMore,
        oldestMessageId: messages.length > 0 ? messages[0]._id : null,
      });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  /**
   * Fetches the next (older) page of messages using the cursor strategy.
   * Prepends the new batch to the front of the existing `messages` array so
   * the conversation timeline stays in chronological order.
   *
   * Guards:
   *  - `hasMore: false`   → no more pages exist, bail immediately.
   *  - `isLoadingMore: true` → a fetch is already in flight, skip duplicate.
   *
   * The `isLoadingMore` flag is read by ChatContainer to suppress the
   * auto-scroll-to-bottom effect so the viewport stays at the top after new
   * older messages are prepended.
   */
  loadMoreMessages: async (userId) => {
    const { hasMore, isLoadingMore, oldestMessageId, messages } = get();
    if (!hasMore || isLoadingMore) return;

    set({ isLoadingMore: true });
    try {
      const res = await axiosInstance.get(
        `/messages/${userId}?cursor=${oldestMessageId}`
      );
      const { messages: olderMessages, hasMore: newHasMore } = res.data;
      set({
        // Prepend older messages; existing tail (newer) stays intact.
        messages: [...olderMessages, ...messages],
        hasMore: newHasMore,
        oldestMessageId:
          olderMessages.length > 0 ? olderMessages[0]._id : oldestMessageId,
      });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isLoadingMore: false });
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

  /**
   * Switches the active conversation. Resets all pagination state alongside
   * `selectedUser` so that cursor data from the previous chat never bleeds
   * into the newly selected one.
   */
  setSelectedUser: (selectedUser) =>
    set({
      selectedUser,
      messages: [],
      hasMore: false,
      isLoadingMore: false,
      oldestMessageId: null,
    }),
}));
