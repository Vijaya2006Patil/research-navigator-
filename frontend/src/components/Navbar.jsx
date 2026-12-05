import { NavLink } from "react-router-dom";

const LINKS = [
  ["/", "Home"],
  ["/learn", "Learn"],
  ["/topic-finder", "Topic Finder"],
  ["/my-plan", "My Plan"],
  ["/library", "Library"],
  ["/saved-plans", "Saved Plans"],
];

export default function Navbar() {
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
      </div>
    </header>
  );
}
