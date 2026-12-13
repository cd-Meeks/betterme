import { NavLink, Link, useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const LINKS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/media", label: "Media" },
  { to: "/fitness", label: "Fitness" },
  { to: "/nutrition", label: "Nutrition" },
  { to: "/sleep", label: "Sleep" },
  { to: "/mood", label: "Mood" },
];

function Navbar() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [theme, toggleTheme] = useTheme();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        Better<span>Me</span>
      </Link>
      {user && (
        <div className="navbar-links">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
      <div className="navbar-user">
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
        {user ? (
          <>
            <NavLink to="/customize" className="navbar-icon" title="Customize dashboard">⚙</NavLink>
            <span className="muted">{user.username}</span>
            <button onClick={handleLogout} className="btn btn-small btn-ghost">Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register" className="btn btn-small btn-primary">Sign up</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
