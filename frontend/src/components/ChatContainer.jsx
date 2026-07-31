/**
 * ChatContainer
 *
 * Renders the active conversation panel: the header, scrollable message history,
 * and the message input form. It is the orchestration point for both the initial
 * data fetch and the real-time Socket.IO subscription for the selected chat.
 *
 * Lifecycle / effect flow:
 *  1. When `selectedUser` changes, fetch the full message history from the REST
 *     API (`getMessages`) and attach the socket listener (`subscribeToMessages`).
 *  2. The effect's cleanup function calls `unsubscribeFromMessages`, ensuring
 *     the listener is removed before the next conversation is opened. This
 *     prevents duplicate handlers and stale-closure bugs.
 *  3. A second effect watches the `messages` array and scrolls the viewport to
 *     the bottom on every new message (both initial load and real-time arrivals).
 *
 * The `ref={messageEndRef}` is placed on each message div (not a sentinel element
 * after the list), so `scrollIntoView` on the last rendered ref naturally scrolls
 * to the most recent message.
 */

import { useChatStore } from "../store/useChatStore";
import { useCallback, useEffect, useRef } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedUser,
    isTyping,
    subscribeToMessages,
    unsubscribeFromMessages,
    subscribeToTyping,
    unsubscribeFromTyping,
    loadMoreMessages,
    isLoadingMore,
    hasMore,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);
  // Ref attached to the scrollable message viewport.
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    getMessages(selectedUser._id);

    subscribeToMessages();
    subscribeToTyping();

    // Cleanup: remove socket listeners when the selected user changes or on unmount.
    return () => {
      unsubscribeFromMessages();
      unsubscribeFromTyping();
    };
  }, [selectedUser._id, getMessages, subscribeToMessages, unsubscribeFromMessages, subscribeToTyping, unsubscribeFromTyping]);

  /**
   * Scroll handler for the message viewport.
   * Fires `loadMoreMessages` only when the user reaches the very top (scrollTop
   * === 0), and only when there are more pages available.
   * `useCallback` prevents creating a new function reference every render,
   * which would cause the onScroll binding to be recreated unnecessarily.
   */
  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current?.scrollTop === 0 && hasMore) {
      loadMoreMessages(selectedUser._id);
    }
  }, [hasMore, loadMoreMessages, selectedUser._id]);

  // Auto-scroll to bottom whenever the message list changes — but NOT when we
  // are loading an older page (isLoadingMore), because in that case we want to
  // preserve the user's current scroll position near the top.
  useEffect(() => {
    if (messageEndRef.current && messages && !isLoadingMore) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoadingMore]);

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        ref={scrollContainerRef}
        onScroll={handleScroll}
      >
        {/* Top loading indicator: shown while fetching an older page */}
        {isLoadingMore && (
          <div className="flex justify-center py-2">
            <span className="loading loading-spinner loading-sm opacity-60" />
          </div>
        )}
        {/* End-of-history marker: shown once the full conversation is loaded */}
        {!hasMore && messages.length > 0 && (
          <p className="text-center text-xs opacity-40 py-1 select-none">
            Beginning of conversation
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message._id}
            // DaisyUI `chat-end` aligns the bubble right for sent messages;
            // `chat-start` aligns it left for received messages.
            className={`chat ${message.senderId === authUser._id ? "chat-end" : "chat-start"}`}
            ref={messageEndRef}
          >
            <div className=" chat-image avatar">
              <div className="size-10 rounded-full border">
                <img
                  src={
                    message.senderId === authUser._id
                      ? authUser.profilePic || "/avatar.png"
                      : selectedUser.profilePic || "/avatar.png"
                  }
                  alt="profile pic"
                />
              </div>
            </div>
            <div className="chat-header mb-1">
              <time className="text-xs opacity-50 ml-1">
                {formatMessageTime(message.createdAt)}
              </time>
            </div>
            <div className="chat-bubble flex flex-col">
              {message.image && (
                <img
                  src={message.image}
                  alt="Attachment"
                  className="sm:max-w-[200px] rounded-md mb-2"
                />
              )}
              {message.text && <p>{message.text}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Typing indicator — shown when the other user is actively composing a message */}
      {isTyping && (
        <div className="chat chat-start px-4 pb-1">
          <div className="chat-image avatar">
            <div className="size-10 rounded-full border">
              <img src={selectedUser.profilePic || "/avatar.png"} alt="typing" />
            </div>
          </div>
          <div className="chat-bubble flex gap-1.5 items-center py-3 px-4 min-h-0">
            <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-300ms]" />
            <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-150ms]" />
            <span className="w-2 h-2 bg-current rounded-full animate-bounce" />
          </div>
        </div>
      )}

      <MessageInput />
    </div>
  );
};
export default ChatContainer;
