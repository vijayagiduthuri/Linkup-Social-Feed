import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const createTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

const formatUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  profilePicture: user.profilePicture || "",
});

// 1. Send OTP to Email
// 1. Send OTP to Email (blocks duplicate accounts)
export const sendOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    let user = await User.findOne({ email });
    // Block if an account already exists with a password (even if email case differed)
    if (user && user.password && user.password.length > 0) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in.",
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    if (!user) {
      user = await User.create({
        email,
        otp,
        otpExpires,
        isEmailVerified: false,
      });
    } else {
      user.otp = otp;
      user.otpExpires = otpExpires;
      await user.save();
    }

    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"LINKUP" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Your LINKUP Verification Code",
      text: `Your LINKUP verification code is ${otp}. This code expires in 10 minutes.`,
      html: `
    <div style="font-family:sans-serif;padding:20px;background:#070c18;color:#f1f5f9;border-radius:12px;">
      <h2 style="color:#60a5fa;">LINKUP Verification</h2>
      <p>Use the code below to verify your email address:</p>
      <div style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:20px 0;color:#fff;">
        ${otp}
      </div>
      <p style="color:#94a3b8;font-size:13px;">This code expires in 10 minutes.</p>
    </div>
  `,
    });

    res.status(200).json({ message: "OTP sent to your email" });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in.",
      });
    }
    res
      .status(500)
      .json({ message: "Failed to send OTP", error: error.message });
  }
};

// 2. Verify OTP
export const verifyOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email });
    if (!user || !user.otp || user.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (user.otpExpires < new Date()) {
      return res
        .status(400)
        .json({ message: "OTP has expired. Request a new one." });
    }

    user.isEmailVerified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "OTP verification failed", error: error.message });
  }
};

// 3. Complete Signup (prevents duplicate email & username)
export const completeSignup = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const username = req.body.username?.trim();
    const password = req.body.password;

    if (!email || !username || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });
    if (!user || !user.isEmailVerified) {
      return res
        .status(400)
        .json({ message: "Please verify your email with OTP first" });
    }
    if (user.password && user.password.length > 0) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in.",
      });
    }

    const existingUsername = await User.findOne({
      username,
      _id: { $ne: user._id },
    });
    if (existingUsername) {
      return res.status(409).json({ message: "Username is already taken" });
    }

    user.username = username;
    user.password = await bcrypt.hash(password, 10);
    await user.save();

    res.status(201).json({
      message: "Account created successfully",
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or username is already registered.",
      });
    }
    res.status(500).json({ message: "Signup failed", error: error.message });
  }
};

// 4. Login
export const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    res.status(200).json({
      message: "Login successful",
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed", error: error.message });
  }
};

// 5. Update Profile Picture (Multer + Cloudinary)
export const updateProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please select an image file" });
    }

    const imageUrl = await uploadBufferToCloudinary(
      req.file.buffer,
      "linkup/profiles",
    );
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePicture: imageUrl },
      { new: true },
    );

    res.status(200).json({
      message: "Profile picture updated",
      user: formatUser(user),
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to upload avatar", error: error.message });
  }
};

// 6. Update Password
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both passwords are required" });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to update password", error: error.message });
  }
};
