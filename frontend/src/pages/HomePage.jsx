/**
 * HomePage
 *
 * The main application shell rendered for authenticated users. Composes the
 * Sidebar and the chat panel side-by-side inside a fixed-height card that fills
 * the viewport below the Navbar (`pt-20` offsets the fixed 64px header).
 *
 * `selectedUser` from the chat store drives a conditional render:
 *  - null → NoChatSelected (empty state prompt)
 *  - a user object → ChatContainer (active conversation)
 *
 * This conditional is the only routing logic on this page; all conversation
 * switching is handled by setting `selectedUser` in the Sidebar, not by URL changes.
 */

import { useChatStore } from "../store/useChatStore";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";

const HomePage = () => {
  const { selectedUser } = useChatStore();

  return (
    <div className="h-screen bg-base-200">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-base-100 rounded-lg shadow-cl w-full max-w-6xl h-[calc(100vh-8rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <Sidebar />

            {/* Swap between empty state and active chat based on selection */}
            {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
          </div>
        </div>
      </div>
    </div>
  );
};
export default HomePage;
