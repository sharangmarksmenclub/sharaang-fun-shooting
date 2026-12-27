import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function applyThemeColor(next) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'light' ? '#f6f7f4' : '#0a0a0b');
}

function ThemeToggle() {
  const toggle = () => {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    applyThemeColor(next);
    try {
      localStorage.setItem('sa-theme', next);
    } catch {
      // Storage may be unavailable; theme still applies for this page.
    }
  };
  return (
    <button
      type="button"
      className="theme-toggle"
      id="themeToggle"
      aria-label="Switch theme"
      title="Switch between light and dark mode"
      onClick={toggle}
    >
      <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4"></circle>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>
      </svg>
      <svg className="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
    </button>
  );
}

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 760) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className={`site-header${menuOpen ? ' menu-open' : ''}`}>
      <div className="container nav-wrap">
        <Link className="brand" to="/" onClick={closeMenu}>
          <img src="/logo-white.png" alt="Sharaang Marksmen Club" className="brand-logo" />
          <span className="brand-text">
            <small>Marksmen Club · Bengaluru</small>
          </span>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mainNav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="nav-toggle-bars" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
        <nav className="nav" id="mainNav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeMenu}>Home</NavLink>
          <NavLink to="/leaderboard" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeMenu}>Leaderboard</NavLink>
          <ThemeToggle />
          {user && user.role === 'admin' ? (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeMenu}>Admin</NavLink>
          ) : user && user.role === 'trainer' ? (
            <NavLink to="/trainer" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeMenu}>Dashboard</NavLink>
          ) : (
            <>
              <NavLink to="/admin/login" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeMenu}>Admin</NavLink>
              <Link to="/trainer/login" className="btn btn-sm btn-outline" onClick={closeMenu}>Trainer Login</Link>
            </>
          )}
          {user && (
            <span className="inline-form">
              <button className="btn btn-sm btn-ghost" type="button" onClick={handleLogout}>Logout</button>
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
