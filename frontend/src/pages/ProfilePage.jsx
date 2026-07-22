/**
 * ProfilePage
 *
 * Allows authenticated users to view their profile details and update their
 * avatar. The page is read-only for name and email — only the profile picture
 * can be changed here.
 *
 * Avatar upload flow:
 *  1. User clicks the camera overlay button, which triggers the hidden file input.
 *  2. `handleImageUpload` reads the file as a base64 data-URI with FileReader.
 *  3. The base64 string is set as local preview state (`selectedImg`) for
 *     immediate visual feedback before the server responds.
 *  4. `updateProfile` is called with the base64 string, which posts it to the
 *     backend where it is uploaded to Cloudinary; the returned CDN URL is then
 *     stored in `authUser.profilePic` in the auth store.
 *
 * The camera label is `pointer-events-none` and `animate-pulse` while an upload
 * is in progress, giving visual feedback that the action is being processed.
 *
 * `createdAt` is displayed as a date string by splitting on "T" to drop the
 * time portion from the ISO 8601 timestamp returned by MongoDB.
 */

import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Camera, Mail, User } from "lucide-react";

const ProfilePage = () => {
  const { authUser, isUpdatingProfile, updateProfile } = useAuthStore();
  // Local preview state allows the UI to show the new avatar immediately,
  // before the Cloudinary URL is returned and stored in authUser.profilePic.
  const [selectedImg, setSelectedImg] = useState(null);

  /**
   * Reads the selected image file as a base64 data-URI, sets the local preview,
   * and triggers the profile update. The upload is fire-and-forget from the
   * component's perspective — success/error feedback is handled by the store
   * via toast notifications.
   */
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.readAsDataURL(file);

    reader.onload = async () => {
      const base64Image = reader.result;
      setSelectedImg(base64Image);
      await updateProfile({ profilePic: base64Image });
    };
  };

  return (
    <div className="h-screen pt-20">
      <div className="max-w-2xl mx-auto p-4 py-8">
        <div className="bg-base-300 rounded-xl p-6 space-y-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold ">Profile</h1>
            <p className="mt-2">Your profile information</p>
          </div>

          {/* avatar upload section */}

          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              {/* Priority: local preview > stored Cloudinary URL > default avatar */}
              <img
                src={selectedImg || authUser.profilePic || "/avatar.png"}
                alt="Profile"
                className="size-32 rounded-full object-cover border-4 "
              />
              <label
                htmlFor="avatar-upload"
                className={`
                  absolute bottom-0 right-0 
                  bg-base-content hover:scale-105
                  p-2 rounded-full cursor-pointer 
                  transition-all duration-200
                  ${isUpdatingProfile ? "animate-pulse pointer-events-none" : ""}
                `}
              >
                <Camera className="w-5 h-5 text-base-200" />
                {/* Hidden input triggered by clicking the camera label above */}
                <input
                  type="file"
                  id="avatar-upload"
                  className="hidden"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUpdatingProfile}
                />
              </label>
            </div>
            <p className="text-sm text-zinc-400">
              {isUpdatingProfile ? "Uploading..." : "Click the camera icon to update your photo"}
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1.5">
              <div className="text-sm text-zinc-400 flex items-center gap-2">
                <User className="w-4 h-4" />
                Full Name
              </div>
              <p className="px-4 py-2.5 bg-base-200 rounded-lg border">{authUser?.fullName}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-sm text-zinc-400 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </div>
              <p className="px-4 py-2.5 bg-base-200 rounded-lg border">{authUser?.email}</p>
            </div>
          </div>

          <div className="mt-6 bg-base-300 rounded-xl p-6">
            <h2 className="text-lg font-medium  mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-zinc-700">
                <span>Member Since</span>
                {/* Split on "T" to display only the date portion of the ISO timestamp */}
                <span>{authUser.createdAt?.split("T")[0]}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span>Account Status</span>
                <span className="text-green-500">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfilePage;
