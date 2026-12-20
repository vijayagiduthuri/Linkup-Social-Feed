import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Link2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function SignUp() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: Username & Password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await API.post("/auth/send-otp", { email });
      showToast("OTP sent to your email!", "success");
      setStep(2);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to send OTP", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await API.post("/auth/verify-otp", { email, otp });
      showToast("Email verified! Now set your details.", "success");
      setStep(3);
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid OTP", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteSignup = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await API.post("/auth/signup", {
        email,
        username,
        password,
      });
      login(data.token, data.user);
      showToast("Welcome to LINKUP!", "success");
      navigate("/");
    } catch (err) {
      showToast(err.response?.data?.message || "Signup failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lu-auth-page lu-fade-in">
      <div className="lu-auth-card">
        <div className="lu-auth-brand">
          <div className="lu-brand-mark lg">
            <Link2 size={22} strokeWidth={2.5} />
          </div>
          <span>LINKUP</span>
        </div>

        <div className="lu-steps">
          <span className={step >= 1 ? "active" : ""}>1. Email</span>
          <span className={step >= 2 ? "active" : ""}>2. OTP</span>
          <span className={step >= 3 ? "active" : ""}>3. Account</span>
        </div>

        {step === 1 && (
          <form className="lu-auth-form" onSubmit={handleSendOtp}>
            <h1>Verify your email</h1>
            <p className="lu-auth-sub">
              We&apos;ll send a 6-digit OTP to your inbox
            </p>
            <div className="lu-field">
              <label htmlFor="email">Email address</label>
              <div className="lu-input-wrap">
                <Mail size={16} />
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <button
              type="submit"
              className="lu-btn-primary full"
              disabled={busy}
            >
              {busy ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="lu-auth-form" onSubmit={handleVerifyOtp}>
            <h1>Enter OTP</h1>
            <p className="lu-auth-sub">Sent to {email}</p>

            <div className="lu-field">
              <label htmlFor="otp">6-digit code</label>
              <div className="lu-input-wrap">
                <ShieldCheck size={16} />
                <input
                  id="otp"
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </div>
            </div>

            <p className="lu-muted-small" style={{ textAlign: "center" }}>
              Didn&apos;t see it in your inbox? Check your{" "}
              <strong>Spam / Junk</strong> folder.
            </p>

            <button
              type="submit"
              className="lu-btn-primary full"
              disabled={busy}
            >
              {busy ? "Verifying..." : "Verify OTP"}
            </button>
            <button
              type="button"
              className="lu-link-btn"
              onClick={() => setStep(1)}
            >
              Change email
            </button>
          </form>
        )}

        {step === 3 && (
          <form className="lu-auth-form" onSubmit={handleCompleteSignup}>
            <h1>Finish your account</h1>
            <p className="lu-auth-sub">Choose your username and password</p>
            <div className="lu-field">
              <label htmlFor="username">Username</label>
              <div className="lu-input-wrap">
                <User size={16} />
                <input
                  id="username"
                  type="text"
                  required
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>
            <div className="lu-field">
              <label htmlFor="password">Password</label>
              <div className="lu-input-wrap">
                <Lock size={16} />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <button
              type="submit"
              className="lu-btn-primary full"
              disabled={busy}
            >
              {busy ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        <p className="lu-auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
