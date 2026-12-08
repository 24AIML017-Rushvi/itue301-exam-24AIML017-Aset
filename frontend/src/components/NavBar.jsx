import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-icon" aria-hidden="true">
            SP
          </span>
          <span className="brand-text">
            Swift<span className="brand-accent">Parcel</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          <span className="nav-toggle-bar" />
          <span className="nav-toggle-bar" />
          <span className="nav-toggle-bar" />
        </button>

        <nav className={`nav-links ${menuOpen ? 'nav-links-open' : ''}`} aria-label="Main navigation">
          <Link
            to="/"
            className={`nav-link ${isActive('/') ? 'nav-link-active' : ''}`}
            onClick={closeMenu}
          >
            Home / Login
          </Link>

          <Link
            to="/book"
            className={`nav-link ${isActive('/book') ? 'nav-link-active' : ''}`}
            onClick={closeMenu}
          >
            Book Parcel
          </Link>

          <Link
            to="/my-parcels"
            className={`nav-link ${isActive('/my-parcels') ? 'nav-link-active' : ''}`}
            onClick={closeMenu}
          >
            My Parcels
          </Link>

          {role === 'agent' && (
            <Link
              to="/agent"
              className={`nav-link nav-link-agent ${isActive('/agent') ? 'nav-link-active' : ''}`}
              onClick={closeMenu}
            >
              Agent Panel
            </Link>
          )}

          {token && (
            <div className="nav-user-group">
              <span className="nav-user-pill">
                <span className="nav-user-role">{role}</span>
                <span className="nav-user-name">{customer?.name || customer?.email || 'User'}</span>
              </span>
              <button type="button" className="btn-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
