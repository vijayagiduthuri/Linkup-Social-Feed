import Post from "../models/Post.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { io } from "../server.js";

// Create Post
export const createPost = async (req, res) => {
  try {
    const content = req.body.content || "";
    let imageUrl = req.body.image || "";

    if (req.file) {
      imageUrl = await uploadBufferToCloudinary(req.file.buffer, "linkup/posts");
    }

    if (!content.trim() && !imageUrl.trim()) {
      return res.status(400).json({
        message: "Post must contain text or an image",
      });
    }

    const post = await Post.create({
      user: req.user.id,
      content: content.trim(),
      image: imageUrl.trim(),
    });

    const populatedPost = await Post.findById(post._id).populate(
      "user",
      "username profilePicture"
    );

    io.emit("postCreated", populatedPost);

    res.status(201).json({
      message: "Post created successfully",
      post: populatedPost,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create post",
      error: error.message,
    });
  }
};

// Get All Posts (with Pagination)
export const getPosts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [posts, totalPosts] = await Promise.all([
      Post.find()
        .populate("user", "username profilePicture")
        .populate("likes", "username profilePicture")
        .populate("comments.user", "username profilePicture")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(),
    ]);

    const totalPages = Math.ceil(totalPosts / limit);

    res.status(200).json({
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch posts" });
  }
};

// Like / Unlike Post
export const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const userId = req.user.id;

    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (id) => id.toString() !== userId
      );
    } else {
      post.likes.push(userId);
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("user", "username profilePicture")
      .populate("likes", "username")
      .populate("comments.user", "username profilePicture");

    io.emit("postUpdated", updatedPost);

    res.status(200).json({
      message: alreadyLiked ? "Post unliked" : "Post liked",
      post: updatedPost,
    });
  } catch (error) {
    res.status(500).json({
      message: "Like operation failed",
      error: error.message,
    });
  }
};

// Add Comment
export const addComment = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text?.trim()) {
      return res.status(400).json({
        message: "Comment cannot be empty",
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    post.comments.push({
      user: req.user.id,
      text: text.trim(),
    });

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("user", "username profilePicture")
      .populate("likes", "username")
      .populate("comments.user", "username profilePicture");

    io.emit("postUpdated", updatedPost);

    res.status(201).json({
      message: "Comment added successfully",
      post: updatedPost,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add comment",
      error: error.message,
    });
  }
};

// Delete Own Post
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You can only delete your own posts",
      });
    }

    await post.deleteOne();

    io.emit("postDeleted", post._id.toString());

    res.status(200).json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete post",
      error: error.message,
    });
  }
};