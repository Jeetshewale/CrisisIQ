import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Navbar({ connected }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="header">
      <div className="brand">
        <Link to="/" className="brand-link">
          <span className="brand-mark">CrisisIQ</span>
          <span className="brand-sub">Incident Command</span>
        </Link>
      </div>

      <nav className="nav-links">
        {user?.role === "admin" && (
          <Link to="/admin" className="nav-link">
            Admin Console
          </Link>
        )}
        {user?.role === "public" && (
          <Link to="/" className="nav-link">
            My Reports
          </Link>
        )}
      </nav>

      <div className="header-right">
        <div className="conn-status">
          <span className={`pulse-dot ${connected ? "" : "offline"}`} />
          {connected ? "Live" : "Reconnecting…"}
        </div>
        {user && (
          <div className="user-chip">
            <span className={`role-badge role-${user.role}`}>{user.role}</span>
            <span className="username">{user.username}</span>
            <button className="logout-btn" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
