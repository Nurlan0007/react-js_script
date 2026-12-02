import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext.jsx';
import { useOrders } from '../../hooks/useOrders.js';
import { useCart } from '../../hooks/useCart.js';
import { setupsSelectors } from '../../features/setups/setupsSlice.js';
import { favoritesSelectors } from '../../features/favorites/favoritesSlice.js';
import { formatMoney } from '../../domain/pricing.js';
import { plural } from '../../utils/format.js';
import { OrderStatusBadge } from '../../components/OrderTimeline.jsx';
import { StatCard } from '../../components/ui.jsx';

/** /account — account information and recent personal activity. */
export default function Profile() {
  const { user, logout, actionLoading, backend } = useAuth();
  const { orders, stats, now } = useOrders();
  const { units } = useCart();
  const setups = useSelector(setupsSelectors.selectAll);
  const favoriteCount = useSelector(favoritesSelectors.selectTotal);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="profile-page">
      <div className="profile-grid">
        <section className="panel">
          <h2>Account</h2>
          <dl className="kv-list">
            <div><dt>Name</dt><dd>{user.displayName}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Sign-in method</dt><dd>{user.providerId === 'google.com' ? 'Google' : 'Email & password'}</dd></div>
            <div><dt>Member since</dt><dd>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</dd></div>
            <div><dt>Last sign-in</dt><dd>{new Date(user.lastLoginAt).toLocaleString()}</dd></div>
            <div><dt>User ID</dt><dd><code>{user.uid}</code></dd></div>
            <div><dt>Data stored in</dt><dd>{backend.label}</dd></div>
          </dl>
          <button type="button" className="btn btn-danger" onClick={handleLogout} disabled={actionLoading}>
            {actionLoading ? 'Signing out…' : 'Log out'}
          </button>
        </section>

        <section className="panel">
          <h2>Your activity</h2>
          <div className="stats-grid compact">
            <StatCard label="Orders" value={stats.orderCount} to="/account/orders" />
            <StatCard label="Total spent" value={formatMoney(stats.totalSpent)} to="/dashboard" />
            <StatCard label="Setups" value={setups.length} to="/account/setups" />
            <StatCard label="Favorites" value={favoriteCount} to="/account/favorites" />
            <StatCard label="In cart" value={plural(units, 'item')} to="/cart" />
            <StatCard label="Saved with promos" value={formatMoney(stats.totalSaved)} />
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="section-heading-row">
          <h2>Recent orders</h2>
          <Link to="/account/orders" className="text-link">All orders →</Link>
        </div>
        {orders.length === 0 ? (
          <p className="muted">No orders yet. <Link to="/products">Start shopping</Link>.</p>
        ) : (
          <ul className="order-list">
            {orders.slice(0, 3).map((order) => (
              <li key={order.id}>
                <Link to={`/account/orders/${order.id}`} className="order-row">
                  <div>
                    <strong>{order.number}</strong>
                    <span className="muted small">{new Date(order.createdAt).toLocaleString()}</span>
                  </div>
                  <OrderStatusBadge order={order} now={now} />
                  <strong>{formatMoney(order.pricing.total)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {setups.length > 0 && (
        <section className="panel">
          <div className="section-heading-row">
            <h2>Recently edited setups</h2>
            <Link to="/account/setups" className="text-link">All setups →</Link>
          </div>
          <ul className="order-list">
            {setups.slice(0, 3).map((setup) => (
              <li key={setup.id}>
                <Link to={`/account/setups/${setup.id}`} className="order-row">
                  <strong>{setup.name}</strong>
                  <span className="muted small">{plural(setup.items.length, 'product')}</span>
                  <span>{formatMoney(setup.budget)} budget</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
