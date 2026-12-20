import { useState } from "react";
import { Heart, MessageCircle, Send, Trash2, X } from "lucide-react";
import Avatar from "./Avatar";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const timeAgo = (date) => {
  const sec = Math.max(1, Math.floor((Date.now() - new Date(date)) / 1000));
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
};

export default function PostCard({ post, onPostUpdated, onPostDeleted }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [comment, setComment] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const [busy, setBusy] = useState(false);

  const liked = post.likes?.some(
    (person) => (person._id || person) === user?.id,
  );
  const isOwner = post.user?._id === user?.id;
  const handle = (post.user?.username || "member")
    .toLowerCase()
    .replace(/\s+/g, "");

  const likedNames = (post.likes || []).map((p) => p?.username).filter(Boolean);

  const handleLike = async () => {
    if (busy) return;
    const previousPost = post;

    // 1. Optimistic instant UI update
    const updatedLikes = liked
      ? (post.likes || []).filter(
          (person) => (person._id || person) !== user?.id,
        )
      : [
          ...(post.likes || []),
          {
            _id: user?.id,
            username: user?.username,
            profilePicture: user?.profilePicture,
          },
        ];

    onPostUpdated({ ...post, likes: updatedLikes });
    setBusy(true);

    try {
      const { data } = await API.put(`/posts/${post._id}/like`);
      onPostUpdated(data.post); // Sync with server truth
    } catch (err) {
      onPostUpdated(previousPost); // Roll back on error
      showToast(
        err.response?.data?.message || "Could not update like",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    const text = comment.trim();
    if (!text) {
      showToast("Comment cannot be empty", "info");
      return;
    }

    const previousPost = post;
    const tempComment = {
      _id: `temp-${Date.now()}`,
      text,
      user: {
        _id: user?.id,
        username: user?.username,
        profilePicture: user?.profilePicture,
      },
      createdAt: new Date().toISOString(),
    };

    // 1. Optimistic instant UI update
    setComment("");
    setShowComments(true);
    onPostUpdated({
      ...post,
      comments: [...(post.comments || []), tempComment],
    });

    try {
      const { data } = await API.post(`/posts/${post._id}/comments`, { text });
      onPostUpdated(data.post); // Replace temp comment with real DB comment
      showToast("Comment added!", "success");
    } catch (err) {
      onPostUpdated(previousPost); // Roll back on error
      setComment(text);
      showToast(
        err.response?.data?.message || "Could not add comment",
        "error",
      );
    }
  };

  const handleDelete = async () => {
    try {
      await API.delete(`/posts/${post._id}`);
      onPostDeleted(post._id);
      showToast("Post deleted", "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not delete post",
        "error",
      );
    }
  };

  return (
    <>
      <article className="lu-card lu-post">
        <div className="lu-post-header">
          <div className="lu-post-author">
            <Avatar user={post.user} size="md" />
            <div>
              <strong>{post.user?.username || "Member"}</strong>
              <span>
                @{handle} · {timeAgo(post.createdAt)}
              </span>
            </div>
          </div>

          {isOwner && (
            <button
              type="button"
              className="lu-delete-btn"
              onClick={handleDelete}
              title="Delete post"
              aria-label="Delete post"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>

        {post.content && <p className="lu-post-text">{post.content}</p>}

        {post.image && (
          <div
            className="lu-post-media"
            onClick={() => setShowFullImage(true)}
            title="Click to view full image"
            style={{
              maxHeight: "480px",
              overflowY: "auto",
              overflowX: "hidden",
              borderRadius: "12px",
              border: "1px solid var(--border)",
              background: "#0a1020",
              cursor: "zoom-in",
            }}
          >
            <img
              src={post.image}
              alt="Post attachment"
              loading="lazy"
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                objectFit: "contain",
              }}
            />
          </div>
        )}

        <div className="lu-post-meta">
          <span>
            <strong>{post.likes?.length || 0}</strong>{" "}
            {post.likes?.length === 1 ? "like" : "likes"}
            {likedNames.length > 0 && (
              <em className="lu-liked-by">
                {" "}
                · {likedNames.slice(0, 3).join(", ")}
                {likedNames.length > 3 ? ` +${likedNames.length - 3}` : ""}
              </em>
            )}
          </span>
          <button
            type="button"
            className="lu-meta-link"
            onClick={() => setShowComments((v) => !v)}
          >
            <strong>{post.comments?.length || 0}</strong>{" "}
            {post.comments?.length === 1 ? "comment" : "comments"}
          </button>
        </div>

        <div className="lu-post-actions">
          <button
            type="button"
            className={`lu-action-btn ${liked ? "liked" : ""}`}
            onClick={handleLike}
            disabled={busy}
          >
            <Heart size={18} fill={liked ? "currentColor" : "none"} />
            <span>{liked ? "Liked" : "Like"}</span>
          </button>

          <button
            type="button"
            className="lu-action-btn"
            onClick={() => setShowComments((v) => !v)}
          >
            <MessageCircle size={18} />
            <span>Comment</span>
          </button>
        </div>

        {showComments && (
          <div className="lu-comments">
            {post.comments?.length ? (
              post.comments.map((item) => (
                <div className="lu-comment-item" key={item._id}>
                  <Avatar user={item.user} size="xs" />
                  <div className="lu-comment-bubble">
                    <strong>{item.user?.username || "Member"}</strong>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="lu-muted-small">
                No comments yet. Start the conversation!
              </p>
            )}

            <form className="lu-comment-form" onSubmit={handleComment}>
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
                maxLength={500}
              />
              <button type="submit" aria-label="Send comment">
                <Send size={15} />
              </button>
            </form>
          </div>
        )}
      </article>

      {/* Full-screen Post Image Viewer Modal */}
      {showFullImage && post.image && (
        <div
          className="lu-photo-modal"
          onClick={() => setShowFullImage(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Post image viewer"
        >
          <button
            type="button"
            className="lu-photo-modal-close"
            onClick={() => setShowFullImage(false)}
            aria-label="Close viewer"
          >
            <X size={22} />
          </button>
          <img
            src={post.image}
            alt="Post attachment"
            className="lu-photo-modal-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
