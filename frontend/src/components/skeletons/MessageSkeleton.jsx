/**
 * MessageSkeleton
 *
 * Loading placeholder rendered inside ChatContainer while message history is
 * being fetched from the API. Mirrors the structure of real message bubbles
 * (avatar, timestamp, bubble) so the layout doesn't shift when content loads.
 *
 * Alternates between `chat-start` and `chat-end` to simulate a realistic
 * back-and-forth conversation pattern during the loading state.
 * Uses DaisyUI's `skeleton` utility class for the animated shimmer effect.
 */

const MessageSkeleton = () => {
  // Six placeholder messages give the impression of a populated conversation
  // without being so tall that they overflow on smaller screens.
  const skeletonMessages = Array(6).fill(null);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {skeletonMessages.map((_, idx) => (
        // Alternate alignment to mimic sent vs. received messages
        <div key={idx} className={`chat ${idx % 2 === 0 ? "chat-start" : "chat-end"}`}>
          <div className="chat-image avatar">
            <div className="size-10 rounded-full">
              <div className="skeleton w-full h-full rounded-full" />
            </div>
          </div>

          <div className="chat-header mb-1">
            <div className="skeleton h-4 w-16" />
          </div>

          <div className="chat-bubble bg-transparent p-0">
            <div className="skeleton h-16 w-[200px]" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageSkeleton;
