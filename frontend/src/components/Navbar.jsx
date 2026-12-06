import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../authContext.jsx";

const LINKS = [
  ["/", "Home"],
  ["/learn", "Learn"],
  ["/topic-finder", "Topic Finder"],
  ["/my-plan", "My Plan"],
  ["/library", "Library"],
  ["/saved-plans", "Saved Plans"],
];

export default function Navbar() {
  const { user, authError, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  async function logout() {
    setLogoutError("");
    setProfileOpen(false);
    try {
      await signOut();
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <header className="nav">
      <div className="container nav-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Research Navigator
        </NavLink>
        <nav aria-label="Main">
          <ul className="nav-links">
            {LINKS.map(([to, label]) => (
              <li key={to}>
                <NavLink to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-account">
          {user ? (
            <>
              <button className="nav-account-button" onClick={logout}>Log out</button>
              <button
                className="nav-profile"
                type="button"
                aria-label="Show account email"
                aria-expanded={profileOpen}
                aria-controls="profile-email"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
                </svg>
              </button>
              {profileOpen && <span className="nav-profile-email" id="profile-email" role="status">{user.email}</span>}
            </>
          ) : (
            <>
              <Link className="nav-account-link" to="/login">Log in</Link>
              <Link className="nav-account-link nav-signup-link" to="/signup">Create account</Link>
            </>
          )}
        </div>
        {(authError || logoutError) && <span className="nav-auth-error" role="status">{logoutError || "Account status unavailable."}</span>}
      </div>
    </header>
  );
}
