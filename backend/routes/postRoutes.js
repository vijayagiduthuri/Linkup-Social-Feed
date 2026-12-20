
import express from "express";

import {
  createPost,
  getPosts,
  toggleLike,
  addComment,
  deletePost,
} from "../controllers/postController.js";
import protect from "../middleware/authMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public feed
router.get("/", getPosts);

// Protected routes
router.post("/", protect, upload.single("imageFile"), createPost);
router.put("/:id/like", authMiddleware, toggleLike);
router.post("/:id/comments", authMiddleware, addComment);
router.delete("/:id", authMiddleware, deletePost);

export default router;
