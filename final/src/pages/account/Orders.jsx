import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useOrders } from '../../hooks/useOrders.js';
import { getOrderProgress, ORDER_STATUS_LABELS } from '../../domain/orderStatus.js';
import { formatMoney } from '../../domain/pricing.js';
import { plural } from '../../utils/format.js';
import Loader from '../../components/Loader.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { OrderStatusBadge } from '../../components/OrderTimeline.jsx';
import { EmptyState, PageHeader } from '../../components/ui.jsx';

/** /account/orders — purchase history. ?status= filter comes from the dashboard links. */
export default function Orders() {
  const { orders, stats, now, loading, error, reload } = useOrders();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') ?? '';
  const [query, setQuery] = useState('');

  const visible = useMemo(
    () =>
      orders.filter((order) => {
        if (statusFilter && getOrderProgress(order, now).status !== statusFilter) return false;
        if (!query) return true;
        const text = `${order.number} ${order.setupName ?? ''} ${order.items.map((l) => l.title).join(' ')}`.toLowerCase();
        return text.includes(query.toLowerCase());
      }),
    [orders, statusFilter, query, now]
  );

  if (loading) return <Loader message="Loading your orders…" />;
  if (error) return <ErrorMessage title="Could not load orders" message={error} onRetry={reload} />;

  return (
    <div className="orders-page">
      <PageHeader
        eyebrow="Purchases"
        title="My orders"
        subtitle={`${plural(stats.orderCount, 'order')} · ${formatMoney(stats.totalSpent)} spent · ${formatMoney(stats.totalSaved)} saved with promo codes`}
      />

      {orders.length === 0 ? (
        <EmptyState icon="📦" title="No orders yet" action={<Link to="/products" className="btn btn-primary">Start shopping</Link>}>
          Orders you place from your cart or a Setup will appear here.
        </EmptyState>
      ) : (
        <>
          <div className="toolbar">
            <div className="chip-group" role="group" aria-label="Filter by status">
              <button type="button" className={`chip ${!statusFilter ? 'active' : ''}`} onClick={() => setSearchParams({})}>All</button>
              {stats.ordersByStatus.filter((row) => row.count > 0).map((row) => (
                <button
                  key={row.status}
                  type="button"
                  className={`chip ${statusFilter === row.status ? 'active' : ''}`}
                  onClick={() => setSearchParams({ status: row.status })}
                >
                  {row.label} ({row.count})
                </button>
              ))}
            </div>
            <label htmlFor="order-search" className="sr-only">Search orders</label>
            <input id="order-search" type="search" placeholder="Search orders…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          {visible.length === 0 ? (
            <EmptyState icon="🔍" title={`No ${ORDER_STATUS_LABELS[statusFilter]?.toLowerCase() ?? ''} orders match`} />
          ) : (
            <ul className="order-list">
              {visible.map((order) => (
                <li key={order.id}>
                  <Link to={order.id} className="order-row">
                    <div>
                      <strong>{order.number}</strong>
                      <span className="muted small">
                        {new Date(order.createdAt).toLocaleString()} · {plural(order.items.length, 'product')}
                        {order.setupName && ` · from setup “${order.setupName}”`}
                      </span>
                    </div>
                    <OrderStatusBadge order={order} now={now} />
                    <strong>{formatMoney(order.pricing.total)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
