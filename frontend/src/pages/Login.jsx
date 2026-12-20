import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Link2, Lock, Mail } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await API.post("/auth/login", form);
      login(data.token, data.user);
      showToast(`Welcome back, ${data.user?.username || "friend"}!`, "success");
      navigate("/");
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid email or password", "error");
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

        <h1>Welcome back</h1>
        <p className="lu-auth-sub">Sign in to connect and share with the community</p>

        <form className="lu-auth-form" onSubmit={handleSubmit}>
          <div className="lu-field">
            <label htmlFor="email">Email</label>
            <div className="lu-input-wrap">
              <Mail size={16} />
              <input
                id="email"
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="lu-btn-primary full" disabled={busy}>
            {busy ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="lu-auth-footer">
          New to LINKUP? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}