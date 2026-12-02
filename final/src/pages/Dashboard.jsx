import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDashboardStats } from '../hooks/useDashboardStats.js';
import { useOrders } from '../hooks/useOrders.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AVAILABILITY_STATUSES, PRODUCT_CATEGORIES } from '../services/api/catalogModel.js';
import { formatMoney } from '../domain/pricing.js';
import { plural } from '../utils/format.js';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import OfflineDataNotice from '../components/OfflineDataNotice.jsx';
import { BreakdownBars, PageHeader, StatCard } from '../components/ui.jsx';

const MAX_PRICE_CAP = 4000;

/** Personal statistics, calculated from the signed-in user's orders. */
function MyActivity() {
  const { isAuthenticated } = useAuth();
  const { stats } = useOrders();

  if (!isAuthenticated) {
    return (
      <section className="panel callout">
        <h2>Your shopping stats</h2>
        <p className="muted"><Link to="/login">Log in</Link> to see what you spent, by category and order status.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="my-activity">
      <h2 id="my-activity" className="section-title">My activity</h2>
      <div className="stats-grid">
        <StatCard label="Total spent" value={formatMoney(stats.totalSpent)} hint={plural(stats.activeCount, 'active order')} to="/account/orders" />
        <StatCard label="Orders placed" value={stats.orderCount} hint={`${stats.fromSetups} from setups`} to="/account/orders" />
        <StatCard label="Average order" value={formatMoney(stats.averageOrder)} />
        <StatCard label="Units bought" value={stats.unitsBought} hint={`${formatMoney(stats.totalSaved)} saved with promos`} />
      </div>
      <div className="breakdown-grid">
        <BreakdownBars
          title="Spending by category"
          emptyText="No purchases yet."
          rows={stats.spendByCategory.map((row) => ({
            key: row.category,
            label: row.category,
            value: row.amount,
            display: formatMoney(row.amount),
            to: `/products?category=${encodeURIComponent(row.category)}`,
          }))}
        />
        <BreakdownBars
          title="Orders by status"
          emptyText="No orders yet."
          rows={stats.ordersByStatus.map((row) => ({
            key: row.status,
            label: row.label,
            value: row.count,
            to: `/account/orders?status=${row.status}`,
          }))}
        />
      </div>
    </section>
  );
}

/** /dashboard — personal stats + catalog analytics with interactive filters. */
export default function Dashboard() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE_CAP);

  const { allItemsCount, stats, categoryBreakdown, statusBreakdown, priceTierBreakdown, topRankedItems, cacheMeta, loading, error, refreshDashboard } =
    useDashboardStats({ selectedCategory, selectedStatus, maxPrice });

  const toggle = (setter, current, value) => setter(current === value ? 'all' : value);
  const filtersActive = selectedCategory !== 'all' || selectedStatus !== 'all' || maxPrice !== MAX_PRICE_CAP;

  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Dashboard"
        title="Insights"
        subtitle="Your purchases and live catalog analytics. Click a bar to filter, or a card to open the records."
        actions={<button type="button" className="btn btn-outline btn-sm" onClick={() => refreshDashboard(true)}>Refresh data</button>}
      />

      <MyActivity />

      <h2 className="section-title">Catalog analytics</h2>
      <OfflineDataNotice cacheMeta={cacheMeta} />

      {loading ? (
        <Loader message="Calculating catalog statistics…" />
      ) : error ? (
        <ErrorMessage title="Could not load analytics" message={error} onRetry={refreshDashboard} />
      ) : (
        <>
          <section className="dashboard-filters-bar" aria-label="Dashboard filters">
            <div className="filters-grid-3">
              <div className="filter-control">
                <label htmlFor="d-category">Category</label>
                <select id="d-category" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                  <option value="all">All categories</option>
                  {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="filter-control">
                <label htmlFor="d-status">Availability</label>
                <select id="d-status" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                  <option value="all">Any</option>
                  {AVAILABILITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="filter-control">
                <label htmlFor="d-price">Max price: {formatMoney(maxPrice)}</label>
                <input id="d-price" type="range" min="100" max={MAX_PRICE_CAP} step="50" value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} />
              </div>
            </div>
            <div className="filters-footer-bar">
              <span>Showing <strong>{stats.totalItems}</strong> of <strong>{allItemsCount}</strong> products</span>
              {filtersActive && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSelectedCategory('all'); setSelectedStatus('all'); setMaxPrice(MAX_PRICE_CAP); }}>
                  Reset filters
                </button>
              )}
            </div>
          </section>

          <div className="stats-grid">
            <StatCard label="Products" value={stats.totalItems} hint={`${stats.totalUnits.toLocaleString()} units in stock`} to="/products" />
            <StatCard label="Inventory value" value={formatMoney(stats.totalInventoryValue)} />
            <StatCard label="Average price" value={formatMoney(stats.averagePrice)} hint={`★ ${stats.averageRating} average rating`} />
            <StatCard label="Low stock" value={stats.lowStockCount} tone="warning" to="/products?status=Low%20Stock" hint="View products →" />
            <StatCard label="Sold out" value={stats.outOfStockCount} tone="danger" to="/products?status=Out%20of%20Stock" hint="View products →" />
            <StatCard label="On sale" value={stats.onSaleCount} tone="success" to="/products?onSale=true" hint="View deals →" />
          </div>

          <div className="breakdown-grid">
            <BreakdownBars
              title="Products by category (click to filter)"
              rows={categoryBreakdown.map((row) => ({
                key: row.category,
                label: row.category,
                value: row.count,
                display: `${row.count} · avg ${formatMoney(row.avgPrice)}`,
                active: selectedCategory === row.category,
                onClick: () => toggle(setSelectedCategory, selectedCategory, row.category),
              }))}
            />
            <BreakdownBars
              title="Availability (click to filter)"
              rows={statusBreakdown.map((row) => ({
                key: row.status,
                label: row.status,
                value: row.count,
                display: `${row.count} · ${row.totalUnits} units`,
                active: selectedStatus === row.status,
                onClick: () => toggle(setSelectedStatus, selectedStatus, row.status),
              }))}
            />
            <BreakdownBars
              title="Price tiers (open in catalog)"
              rows={priceTierBreakdown.map((row) => ({
                key: row.label,
                label: row.label,
                value: row.count,
                display: `${row.count} (${row.share}%)`,
                to: `/products?minPrice=${row.min}${Number.isFinite(row.max) ? `&maxPrice=${row.max - 1}` : ''}${selectedCategory !== 'all' ? `&category=${encodeURIComponent(selectedCategory)}` : ''}`,
              }))}
            />
          </div>

          <section className="panel">
            <h3>Top rated</h3>
            <ol className="top-list">
              {topRankedItems.map((item) => (
                <li key={item.id}>
                  <Link to={`/products/${item.id}`}>{item.title}</Link>
                  <span className="muted">★ {item.rating.toFixed(2)} · {formatMoney(item.price)}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
