/**
 * MessageInput
 *
 * Handles all user input for composing and sending a message, including:
 *  - Text entry via a controlled input
 *  - Image attachment via a hidden file input triggered by a toolbar button
 *  - Image preview with a remove action before sending
 *  - Form submission (both Enter key and Send button)
 *
 * Image handling flow:
 *  1. The user clicks the image button → `fileInputRef.current.click()` opens
 *     the native OS file picker (the actual <input type="file"> is hidden).
 *  2. `handleImageChange` reads the selected file with FileReader and converts
 *     it to a base64 data-URI stored in `imagePreview`.
 *  3. On send, the base64 string is passed directly to the store's `sendMessage`,
 *     which forwards it to the backend where it is uploaded to Cloudinary.
 *
 * Resetting the file input value (`fileInputRef.current.value = ""`) is required
 * because file inputs are uncontrolled — setting the value to "" is the only way
 * to allow the same file to be reselected after removal.
 */

import { useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { Image, Send, X } from "lucide-react";
import toast from "react-hot-toast";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  // Holds the setTimeout ID so it can be cancelled on each new keystroke.
  const typingTimeoutRef = useRef(null);

  const { sendMessage, selectedUser } = useChatStore();
  const { socket } = useAuthStore();

  /**
   * Validates that the selected file is an image, then reads it as a base64
   * data-URI for preview and later upload. Non-image files are rejected with a toast.
   */
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    // Reset the file input so the same file can be re-selected if needed.
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    // Guard: prevent sending an empty message with no text and no image.
    if (!text.trim() && !imagePreview) return;

    // Immediately stop the typing indicator on the receiver's end.
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit("stopTyping", { receiverId: selectedUser._id });

    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
      });

      // Clear form
      setText("");
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  /**
   * Fires on every keystroke. Emits "typing" immediately, then schedules
   * "stopTyping" after 1.5 s of inactivity. Each new keystroke clears the
   * previous timeout, so "stopTyping" only fires once the user truly pauses.
   */
  const handleTyping = (e) => {
    setText(e.target.value);
    if (!socket || !selectedUser) return;

    socket.emit("typing", { receiverId: selectedUser._id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", { receiverId: selectedUser._id });
    }, 1500);
  };

  return (
    <div className="p-4 w-full">
      {imagePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
            />
            <button
              onClick={removeImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300
              flex items-center justify-center"
              type="button"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-center gap-2">
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            className="w-full input input-bordered rounded-lg input-sm sm:input-md"
            placeholder="Type a message..."
            value={text}
            onChange={handleTyping}
          />
          {/* Hidden file input — triggered programmatically by the image button below */}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          {/* Image attachment button; turns green when an image is staged */}
          <button
            type="button"
            className={`hidden sm:flex btn btn-circle
                     ${imagePreview ? "text-emerald-500" : "text-zinc-400"}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <Image size={20} />
          </button>
        </div>
        <button
          type="submit"
          className="btn btn-sm btn-circle"
          disabled={!text.trim() && !imagePreview}
        >
          <Send size={22} />
        </button>
      </form>
    </div>
  );
};
export default MessageInput;
