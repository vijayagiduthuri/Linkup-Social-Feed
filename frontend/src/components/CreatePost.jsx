import { useRef, useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import API from "../services/api";
import Avatar from "./Avatar";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import heic2any from "heic2any";

const ALLOWED_IMAGE_EXT =
  /\.(jpg|jpeg|png|gif|webp|avif|heic|heif|svg|bmp|tiff|tif|ico|jfif)$/i;

export default function CreatePost({ onPostCreated }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileRef = useRef(null);

  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isHeic =
      /\.(heic|heif)$/i.test(file.name) ||
      file.type === "image/heic" ||
      file.type === "image/heif";
    const isImage =
      file.type.startsWith("image/") || ALLOWED_IMAGE_EXT.test(file.name);

    if (!isImage) {
      showToast("Please select a valid image file", "error");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Image must be under 10 MB", "error");
      return;
    }

    setImageFile(file);

    try {
      let previewBlob = file;
      if (isHeic) {
        showToast("Converting HEIC for preview...", "info");
        const converted = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.8,
        });
        previewBlob = Array.isArray(converted) ? converted[0] : converted;
      }
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(previewBlob);
    } catch {
      showToast("Selected HEIC — preview will show after posting", "info");
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !imageFile) {
      showToast("Add some text or pick an image", "info");
      return;
    }

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("content", content.trim());
      if (imageFile) formData.append("imageFile", imageFile);

      const { data } = await API.post("/posts", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setContent("");
      clearImage();
      onPostCreated(data.post);
      showToast("Post published!", "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not create post",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="lu-card lu-composer" onSubmit={handleSubmit}>
      <div className="lu-composer-row">
        <Avatar user={user} size="md" />
        <textarea
          className="lu-composer-input"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`What's on your mind, ${user?.username || "there"}?`}
          rows={3}
          maxLength={3000}
        />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      {preview && (
        <div
          className="lu-image-preview"
          style={{
            position: "relative",
            marginTop: "12px",
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid #1e2d4a",
            background: "#0a1020",
          }}
        >
          <img
            src={preview}
            alt="Post preview"
            style={{
              width: "100%",
              maxHeight: "320px",
              objectFit: "cover",
              display: "block",
            }}
          />
          <button
            type="button"
            className="lu-preview-close"
            onClick={clearImage}
            aria-label="Remove image"
            style={{
              position: "absolute",
              top: "8px",
              right: "8px",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              border: "1px solid #1e2d4a",
              background: "rgba(7, 12, 24, 0.85)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="lu-composer-footer">
        <button
          type="button"
          className="lu-media-btn"
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus size={18} />
          <span>{imageFile ? "Change photo" : "Upload photo"}</span>
        </button>

        <button
          type="submit"
          className="lu-btn-primary"
          disabled={busy || (!content.trim() && !imageFile)}
        >
          <Send size={15} />
          <span>{busy ? "Uploading..." : "Post"}</span>
        </button>
      </div>
    </form>
  );
}
