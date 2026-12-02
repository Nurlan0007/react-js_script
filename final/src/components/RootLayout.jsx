import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import NavBar from './NavBar.jsx';
import UpdatePrompt from './UpdatePrompt.jsx';
import Loader from './Loader.jsx';
import { useUserDataSync } from '../hooks/useUserDataSync.js';
import { mergeNoticeDismissed, selectSession } from '../features/session/sessionSlice.js';

/** Shared layout of every page: navigation, notices, the page (<Outlet />) and the footer. */
export default function RootLayout() {
  useUserDataSync();
  const dispatch = useDispatch();
  const session = useSelector(selectSession);

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <NavBar />
      <UpdatePrompt />

      <main id="main" className="main-content">
        <div className="container">
          {session.mergedItems > 0 && (
            <div className="form-alert info notice-row" role="status">
              <span>We moved {session.mergedItems} item(s) from your guest cart and favorites into your account.</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => dispatch(mergeNoticeDismissed())}>OK</button>
            </div>
          )}
          {session.status === 'failed' && (
            <div className="form-alert error" role="alert">Could not load your saved data: {session.error?.message}</div>
          )}
          {/* Lazy pages load inside the layout, so the navigation stays visible. */}
          <Suspense fallback={<Loader message="Loading page…" />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <strong>TechVault</strong>
            <p>React end-term project · React 18, Redux Toolkit, React Router, Firebase, PWA.</p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            <Link to="/products">Products</Link>
            <Link to="/account/setups">Setups</Link>
            <Link to="/account/orders">Orders</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/about">About</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
