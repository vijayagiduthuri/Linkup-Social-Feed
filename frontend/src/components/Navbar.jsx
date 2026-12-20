import { NavLink, useNavigate } from "react-router-dom";
import { Home, Link2, LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = (user?.username || "U").charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="lu-navbar">
      <div className="lu-navbar-inner">
        <NavLink to="/" className="lu-brand">
          <div className="lu-brand-mark">
            <Link2 size={18} strokeWidth={2.5} />
          </div>
          <span className="lu-brand-text">LINKUP</span>
        </NavLink>

        <nav className="lu-nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `lu-nav-link ${isActive ? "active" : ""}`
            }
          >
            <Home size={16} />
            <span>Feed</span>
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `lu-nav-link ${isActive ? "active" : ""}`
            }
          >
            <User size={16} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="lu-nav-right">
          <NavLink to="/profile" className="lu-nav-avatar" title={user?.username}>
            {initial}
          </NavLink>
          <button
            type="button"
            className="lu-logout-btn"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}