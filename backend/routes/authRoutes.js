import express from "express";
import {
  sendOtp,
  verifyOtp,
  completeSignup,
  login,
  updateProfilePicture,
  updatePassword,
} from "../controllers/authController.js";
import protect from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/signup", completeSignup);
router.post("/login", login);
router.put("/profile-picture", protect, upload.single("avatar"), updateProfilePicture);
router.put("/update-password", protect, updatePassword);

export default router;