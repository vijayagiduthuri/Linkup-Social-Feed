import { useEffect, useMemo, useRef, useState } from "react";
import { Mail, Camera, X } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Navbar from "../components/Navbar";
import PostCard from "../components/PostCard";

const ALLOWED_IMAGE_EXT =
  /\.(jpg|jpeg|png|gif|webp|avif|heic|heif|svg|bmp|tiff|tif|ico|jfif)$/i;

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const avatarInputRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("posts"); // "posts" | "liked" | "commented" | "settings"
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  // Password update state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // Avatar upload state
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const { data } = await API.get("/posts");
        setPosts(Array.isArray(data) ? data : data.posts || []);
      } catch (err) {
        showToast(
          err.response?.data?.message || "Failed to load profile posts",
          "error"
        );
      } finally {
        setLoading(false);
      }
    };
    loadPosts();
  }, [showToast]);

  const handlePostUpdated = (updatedPost) => {
    if (!updatedPost) return;
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
    );
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage =
      file.type.startsWith("image/") || ALLOWED_IMAGE_EXT.test(file.name);

    if (!isImage) {
      showToast("Please select a valid image file", "error");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Profile photo must be under 10 MB", "error");
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const { data } = await API.put("/auth/profile-picture", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser(data.user);
      showToast("Profile picture updated!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Avatar upload failed", "error");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await API.put("/auth/update-password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password updated successfully!", "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not update password",
        "error"
      );
    } finally {
      setSavingPw(false);
    }
  };

  const myPosts = useMemo(
    () => posts.filter((p) => p.user?._id === user?.id),
    [posts, user?.id]
  );

  const likedPosts = useMemo(
    () =>
      posts.filter((p) =>
        p.likes?.some((person) => (person._id || person) === user?.id)
      ),
    [posts, user?.id]
  );

  const commentedPosts = useMemo(
    () =>
      posts.filter((p) =>
        p.comments?.some((c) => (c.user?._id || c.user) === user?.id)
      ),
    [posts, user?.id]
  );

  const totalLikesReceived = useMemo(
    () => myPosts.reduce((sum, p) => sum + (p.likes?.length || 0), 0),
    [myPosts]
  );

  const activeList =
    tab === "posts"
      ? myPosts
      : tab === "liked"
      ? likedPosts
      : commentedPosts;

  const handle = (user?.username || "user").toLowerCase().replace(/\s+/g, "");
  const initial = (user?.username || "U").charAt(0).toUpperCase();

  return (
    <div className="lu-page">
      <Navbar />

      <main className="lu-container">
        <section className="lu-card lu-profile-card">
          <div className="lu-profile-cover" />
          <div className="lu-profile-body">
            {/* Click avatar to view photo; click camera badge to upload new photo */}
            <div className="lu-avatar-edit-wrap">
              <div
                className="lu-profile-avatar"
                onClick={() => {
                  if (user?.profilePicture) {
                    setShowPhotoModal(true);
                  } else {
                    avatarInputRef.current?.click();
                  }
                }}
                title={
                  user?.profilePicture
                    ? "View profile photo"
                    : "Upload profile photo"
                }
              >
                {user?.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={user.username}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  initial
                )}
              </div>
              <button
                type="button"
                className="lu-avatar-cam-badge"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="Upload profile photo"
                title="Upload new profile photo"
              >
                <Camera size={14} />
              </button>
            </div>

            <div className="lu-profile-info">
              <h1>{user?.username || "User"}</h1>
              <p className="lu-profile-handle">@{handle}</p>
              {user?.email && (
                <p className="lu-profile-email">
                  <Mail size={14} /> {user.email}
                </p>
              )}
            </div>

            <div className="lu-profile-stats">
              <div>
                <strong>{myPosts.length}</strong>
                <span>Posts</span>
              </div>
              <div>
                <strong>{totalLikesReceived}</strong>
                <span>Likes received</span>
              </div>
              <div>
                <strong>{likedPosts.length}</strong>
                <span>Liked</span>
              </div>
              <div>
                <strong>{commentedPosts.length}</strong>
                <span>Commented</span>
              </div>
            </div>
          </div>

          <div
            className="lu-profile-tabs"
            style={{ gridTemplateColumns: "repeat(4, 1fr)" }}
          >
            <button
              type="button"
              className={`lu-tab-btn ${tab === "posts" ? "active" : ""}`}
              onClick={() => setTab("posts")}
            >
              Posts ({myPosts.length})
            </button>
            <button
              type="button"
              className={`lu-tab-btn ${tab === "liked" ? "active" : ""}`}
              onClick={() => setTab("liked")}
            >
              Liked ({likedPosts.length})
            </button>
            <button
              type="button"
              className={`lu-tab-btn ${tab === "commented" ? "active" : ""}`}
              onClick={() => setTab("commented")}
            >
              Commented ({commentedPosts.length})
            </button>
            <button
              type="button"
              className={`lu-tab-btn ${tab === "settings" ? "active" : ""}`}
              onClick={() => setTab("settings")}
            >
              Settings
            </button>
          </div>
        </section>

        {/* Hidden file input accepting all image extensions */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleAvatarUpload}
        />

        {tab === "settings" ? (
          <div className="lu-card lu-settings-card">
            <h2>Profile Picture</h2>
            <button
              type="button"
              className="lu-btn-primary"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
            >
              <Camera size={16} />
              <span>
                {uploadingAvatar ? "Uploading..." : "Upload New Profile Photo"}
              </span>
            </button>

            <hr className="lu-divider" />

            <h2>Update Password</h2>
            <form className="lu-auth-form" onSubmit={handleChangePassword}>
              <div className="lu-field">
                <label htmlFor="current-password">Current Password</label>
                <div className="lu-input-wrap">
                  <input
                    id="current-password"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                </div>
              </div>

              <div className="lu-field">
                <label htmlFor="new-password">New Password</label>
                <div className="lu-input-wrap">
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="lu-btn-primary"
                disabled={savingPw}
              >
                {savingPw ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        ) : loading ? (
          <div className="lu-card lu-empty">Loading profile...</div>
        ) : activeList.length ? (
          activeList.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onPostUpdated={handlePostUpdated}
              onPostDeleted={handlePostDeleted}
            />
          ))
        ) : (
          <div className="lu-card lu-empty">
            {tab === "posts"
              ? "You haven't posted anything yet. Head to the Feed to share your first post!"
              : tab === "liked"
              ? "You haven't liked any posts yet."
              : "You haven't commented on any posts yet."}
          </div>
        )}
      </main>

      {/* Full-screen Profile Photo Viewer Modal */}
      {showPhotoModal && user?.profilePicture && (
        <div
          className="lu-photo-modal"
          onClick={() => setShowPhotoModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Profile photo viewer"
        >
          <button
            type="button"
            className="lu-photo-modal-close"
            onClick={() => setShowPhotoModal(false)}
            aria-label="Close viewer"
          >
            <X size={22} />
          </button>
          <img
            src={user.profilePicture}
            alt={user.username}
            className="lu-photo-modal-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}