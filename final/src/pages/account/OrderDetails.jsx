import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useOrder, useOrders } from '../../hooks/useOrders.js';
import { useCart } from '../../hooks/useCart.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getOrderProgress } from '../../domain/orderStatus.js';
import { formatMoney } from '../../domain/pricing.js';
import Loader from '../../components/Loader.jsx';
import PriceSummary from '../../components/PriceSummary.jsx';
import OrderTimeline, { OrderStatusBadge } from '../../components/OrderTimeline.jsx';
import { ConfirmDialog } from '../../components/Modal.jsx';
import { EmptyState, ProductThumb } from '../../components/ui.jsx';

/** /account/orders/:orderId — order details, live timeline, cancel, buy again. */
export default function OrderDetails() {
  const { orderId } = useParams();
  const { order, loading, notFound } = useOrder(orderId);
  const { now, cancelOrder, cancellingId } = useOrders();
  const { addManyToCart } = useCart();
  const { notify } = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (loading) return <Loader message="Loading order…" />;
  if (notFound) {
    return (
      <EmptyState icon="📦" title="Order not found" action={<Link to="/account/orders" className="btn btn-primary">All orders</Link>}>
        This order does not exist in your account.
      </EmptyState>
    );
  }

  const progress = getOrderProgress(order, now);

  const handleCancel = async () => {
    try {
      await cancelOrder(order.id);
      notify(`Order ${order.number} cancelled. Items returned to stock.`, 'info');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setConfirmCancel(false);
    }
  };

  const handleBuyAgain = async () => {
    try {
      await addManyToCart(order.items);
      notify('All items were added to your cart.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="order-details-page">
      <div className="details-top-nav">
        <Link to="/account/orders" className="btn btn-outline btn-sm">← All orders</Link>
      </div>

      <header className="setup-hero">
        <div>
          <p className="muted small">Order</p>
          <h1>{order.number}</h1>
          <p className="muted">
            Placed {new Date(order.createdAt).toLocaleString()}
            {order.setupId && (
              <> · from setup <Link to={`/account/setups/${order.setupId}`}>{order.setupName}</Link></>
            )}
          </p>
        </div>
        <OrderStatusBadge order={order} now={now} />
      </header>

      <section className="panel">
        <OrderTimeline order={order} now={now} />
      </section>

      <div className="checkout-layout">
        <section className="panel">
          <h2>Items</h2>
          <ul className="checkout-lines">
            {order.items.map((line) => (
              <li key={line.productId}>
                <Link to={`/products/${line.productId}`} className="checkout-line-name"><ProductThumb image={line.image} />{line.qty} × {line.title}</Link>
                <span>{formatMoney(line.price * line.qty)}</span>
              </li>
            ))}
          </ul>
          <h2>Delivery</h2>
          <p>
            {order.shippingAddress.fullName} · {order.shippingAddress.phone}<br />
            {order.shippingAddress.address}, {order.shippingAddress.city}
          </p>
        </section>

        <aside className="summary-card">
          <h2>Paid</h2>
          <PriceSummary totals={order.pricing}>
            {progress.cancellable && (
              <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirmCancel(true)} disabled={cancellingId === order.id}>
                {cancellingId === order.id ? 'Cancelling…' : 'Cancel order'}
              </button>
            )}
            <button type="button" className="btn btn-outline btn-block" onClick={handleBuyAgain}>Buy again</button>
          </PriceSummary>
        </aside>
      </div>

      {confirmCancel && (
        <ConfirmDialog
          title="Cancel this order?"
          message="The order will be cancelled and all items go back to stock. This cannot be undone."
          confirmLabel="Cancel order"
          danger
          busy={cancellingId === order.id}
          onCancel={() => setConfirmCancel(false)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}
