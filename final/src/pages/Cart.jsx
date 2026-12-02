import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart.js';
import { useSetups } from '../hooks/useSetups.js';
import { useLiveProducts } from '../hooks/useLiveProducts.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { calculateTotals, formatMoney } from '../domain/pricing.js';
import { MAX_QTY_PER_LINE } from '../domain/cart.js';
import Loader from '../components/Loader.jsx';
import PriceSummary from '../components/PriceSummary.jsx';
import SetupFormModal from '../components/SetupFormModal.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { EmptyState, PageHeader, ProductThumb, QuantityStepper } from '../components/ui.jsx';

/** /cart — works for guests (saved in this browser) and signed-in users (saved in the account). */
export default function Cart() {
  const { items, loading, error, setQty, removeFromCart, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { createSetup } = useSetups();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);
  const [saveAsSetup, setSaveAsSetup] = useState(false);

  const productIds = useMemo(() => items.map((line) => line.productId), [items]);
  const live = useLiveProducts(productIds);
  const totals = useMemo(() => calculateTotals(items), [items]);
  const stockProblems = items.filter((line) => live.byId[line.productId] && live.byId[line.productId].stock < line.qty);

  const handleRemove = async (line) => {
    try {
      await removeFromCart(line.productId);
      notify(`Removed ${line.title}.`, 'info');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading) return <Loader message="Loading your cart…" />;

  return (
    <div className="cart-page">
      <PageHeader
        eyebrow={isAuthenticated ? 'Saved to your account' : 'Guest cart · saved in this browser'}
        title="Your cart"
        subtitle={isAuthenticated ? undefined : 'Log in and this cart moves into your account automatically.'}
      />

      {error && <div className="form-alert error" role="alert">Could not save the cart: {error}. Your last change was undone.</div>}

      {items.length === 0 ? (
        <EmptyState icon="🛒" title="Your cart is empty" action={<Link to="/products" className="btn btn-primary">Browse products</Link>}>
          Add products from the catalog, or check out a whole Setup.
        </EmptyState>
      ) : (
        <div className="checkout-layout">
          <section className="line-list" aria-label="Cart items">
            {items.map((line) => {
              const product = live.byId[line.productId];
              const max = Math.max(1, Math.min(product?.stock ?? MAX_QTY_PER_LINE, MAX_QTY_PER_LINE));
              return (
                <article key={line.productId} className="line-row">
                  <div className="line-info">
                    <ProductThumb image={line.image ?? product?.image} />
                    <Link to={`/products/${line.productId}`} className="line-title">{line.title}</Link>
                    <span className="muted small">{line.brand} · {line.category}</span>
                    {product && product.stock < line.qty && (
                      <span className="line-warning">Only {product.stock} left in stock</span>
                    )}
                    {product && product.price !== line.price && (
                      <span className="line-note">Price is now {formatMoney(product.price)}</span>
                    )}
                  </div>
                  <QuantityStepper value={line.qty} max={max} onChange={(qty) => setQty(line.productId, qty)} />
                  <span className="line-total">{formatMoney(line.price * line.qty)}</span>
                  <button type="button" className="btn-icon-action danger" onClick={() => handleRemove(line)} aria-label={`Remove ${line.title}`}>
                    🗑
                  </button>
                </article>
              );
            })}
            <div className="line-list-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(true)}>Clear cart</button>
              {isAuthenticated && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSaveAsSetup(true)}>
                  Save cart as a Setup
                </button>
              )}
            </div>
          </section>

          <aside className="summary-card">
            <h2>Summary</h2>
            <PriceSummary totals={totals}>
              {stockProblems.length > 0 && (
                <p className="line-warning">Lower the quantity of {stockProblems.length} item(s) before checkout.</p>
              )}
              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={stockProblems.length > 0}
                onClick={() => navigate('/checkout')}
              >
                {isAuthenticated ? 'Go to checkout' : 'Log in to check out'}
              </button>
              <p className="muted small">Promo codes are applied at checkout.</p>
            </PriceSummary>
          </aside>
        </div>
      )}

      {confirmClear && (
        <ConfirmDialog
          title="Clear the cart?"
          message="All products will be removed from your cart."
          confirmLabel="Clear cart"
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={async () => {
            setConfirmClear(false);
            await clearCart().catch((err) => notify(err.message, 'error'));
          }}
        />
      )}

      {saveAsSetup && (
        <SetupFormModal
          title="Save cart as a Setup"
          submitLabel="Create setup"
          initial={{ name: 'My new setup', budget: Math.ceil(totals.subtotal / 100) * 100 || 1500 }}
          onClose={() => setSaveAsSetup(false)}
          onSubmit={async (values) => {
            const setup = await createSetup({ ...values, items });
            notify(`Setup “${setup.name}” created with ${items.length} products.`);
            navigate(`/account/setups/${setup.id}`);
          }}
        />
      )}
    </div>
  );
}
