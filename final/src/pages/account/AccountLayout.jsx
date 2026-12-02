import { NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext.jsx';
import { setupsSelectors } from '../../features/setups/setupsSlice.js';
import { ordersSelectors } from '../../features/orders/ordersSlice.js';
import { favoritesSelectors } from '../../features/favorites/favoritesSlice.js';

/** Shared layout of the protected /account/* pages (nested routes render in <Outlet />). */
export default function AccountLayout() {
  const { user } = useAuth();
  const setupCount = useSelector(setupsSelectors.selectTotal);
  const orderCount = useSelector(ordersSelectors.selectTotal);
  const favoriteCount = useSelector(favoritesSelectors.selectTotal);

  const tabs = [
    { to: '/account', label: 'Profile', end: true },
    { to: '/account/setups', label: 'Setups', count: setupCount },
    { to: '/account/orders', label: 'Purchases', count: orderCount },
    { to: '/account/favorites', label: 'Favorites', count: favoriteCount },
  ];

  return (
    <div className="account-shell">
      <div className="account-heading">
        <div className="identity-avatar" aria-hidden="true">{user.displayName.charAt(0).toUpperCase()}</div>
        <div>
          <p className="muted small">Signed in as</p>
          <strong>{user.displayName}</strong> <span className="muted">· {user.email}</span>
        </div>
      </div>
      <nav className="account-tabs" aria-label="Account sections">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => `account-tab ${isActive ? 'active' : ''}`}>
            {tab.label}
            {tab.count > 0 && <span className="tab-count">{tab.count}</span>}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
