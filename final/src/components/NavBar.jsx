import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../hooks/useCart.js';
import NetworkStatus from './NetworkStatus.jsx';

const linkClass = ({ isActive }) => `nav-item ${isActive ? 'active' : ''}`;

/** Top navigation. Shows the signed-in user, the cart count and the online/offline status. */
export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, loading, logout, actionLoading } = useAuth();
  const { units } = useCart();
  const navigate = useNavigate();
  const close = () => setMenuOpen(false);

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar-header">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={close}>
          <span className="brand-icon" aria-hidden="true">⚡</span>
          <span className="brand-text">
            <span className="brand-name">TechVault</span>
            <span className="brand-tag">Setup Builder store</span>
          </span>
        </Link>

        <NetworkStatus />

        <Link to="/cart" className="cart-link mobile-only" aria-label={`Cart, ${units} items`} onClick={close}>
          🛒{units > 0 && <span className="cart-badge">{units}</span>}
        </Link>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav id="main-nav" className={`navbar-links ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/" end className={linkClass} onClick={close}>Home</NavLink>
          <NavLink to="/products" className={linkClass} onClick={close}>Products</NavLink>
          <NavLink to="/dashboard" className={linkClass} onClick={close}>Dashboard</NavLink>
          <NavLink to="/about" className={linkClass} onClick={close}>About</NavLink>
          <NavLink to="/cart" className={(state) => `${linkClass(state)} cart-link desktop-only`} onClick={close} aria-label={`Cart, ${units} items`}>
            🛒 Cart{units > 0 && <span className="cart-badge">{units}</span>}
          </NavLink>

          <div className="navbar-auth-group">
            {loading ? (
              <span className="muted small">…</span>
            ) : isAuthenticated ? (
              <>
                <NavLink to="/account" className={(state) => `${linkClass(state)} nav-profile-pill`} onClick={close}>
                  <span className="nav-avatar" aria-hidden="true">{user.displayName.charAt(0).toUpperCase()}</span>
                  <span className="nav-profile-email">{user.displayName}</span>
                </NavLink>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout} disabled={actionLoading}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass} onClick={close}>Log in</NavLink>
                <NavLink to="/signup" className={(state) => `${linkClass(state)} nav-cta`} onClick={close}>Sign up</NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
