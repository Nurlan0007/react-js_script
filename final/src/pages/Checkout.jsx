import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCheckout } from '../hooks/useCheckout.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { validateShippingAddress } from '../services/ordersService.js';
import { formatMoney, PROMO_CODES } from '../domain/pricing.js';
import Loader from '../components/Loader.jsx';
import PriceSummary from '../components/PriceSummary.jsx';
import { EmptyState, FormField, PageHeader, ProductThumb } from '../components/ui.jsx';

/**
 * /checkout            — buy the cart
 * /checkout?setup=ID   — buy every product of a Setup
 * Protected route. Placing the order runs the stock transaction in ordersService.
 */
export default function Checkout() {
  const [searchParams] = useSearchParams();
  const setupId = searchParams.get('setup');
  const checkout = useCheckout(setupId);
  const { user } = useAuth();
  const { notify } = useToast();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ fullName: user?.displayName ?? '', phone: '', city: '', address: '' });
  const [errors, setErrors] = useState({});
  const [promoInput, setPromoInput] = useState('');

  const change = (field) => (event) => setAddress((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    checkout.clearError();
    const found = validateShippingAddress(address);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      const order = await checkout.submit(address);
      notify(`Order ${order.number} placed! Stock has been reserved.`);
      navigate(`/account/orders/${order.id}`, { replace: true });
    } catch (err) {
      if (err.fields) setErrors(err.fields);
    }
  };

  if (checkout.setupMissing) {
    return (
      <EmptyState icon="🧩" title="Setup not found" action={<Link to="/account/setups" className="btn btn-primary">My setups</Link>}>
        The setup you want to buy does not exist or was deleted.
      </EmptyState>
    );
  }

  if (checkout.lines.length === 0) {
    return (
      <EmptyState icon="🛒" title="Nothing to check out" action={<Link to="/products" className="btn btn-primary">Browse products</Link>}>
        Your cart is empty.
      </EmptyState>
    );
  }

  return (
    <div className="checkout-page">
      <PageHeader
        eyebrow={checkout.source === 'setup' ? `Buying setup “${checkout.setup.name}”` : 'Buying your cart'}
        title="Checkout"
        subtitle="Prices and stock below are live. Stock is checked again when you place the order."
      />

      <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
        <div className="checkout-main">
          <section className="panel">
            <h2>1. Items</h2>
            {checkout.liveLoading && <Loader message="Checking live stock…" />}
            <ul className="checkout-lines">
              {checkout.lines.map((line) => (
                <li key={line.productId} className={line.outOfStock ? 'has-problem' : ''}>
                  <span className="checkout-line-name"><ProductThumb image={line.image} />{line.qty} × {line.title}</span>
                  <span>{formatMoney(line.price * line.qty)}</span>
                  {line.outOfStock && <span className="line-warning">Only {line.stock} in stock</span>}
                  {line.priceChanged && <span className="line-note">Price updated to the current price</span>}
                </li>
              ))}
            </ul>
            {checkout.blocked && (
              <p className="line-warning">
                Some items are not available in this quantity.{' '}
                <Link to={checkout.source === 'setup' ? `/account/setups/${setupId}` : '/cart'}>Fix quantities</Link>
              </p>
            )}
          </section>

          <section className="panel">
            <h2>2. Delivery</h2>
            <div className="form-grid">
              <FormField id="ship-name" label="Full name" error={errors.fullName}>
                {(a11y) => <input {...a11y} value={address.fullName} onChange={change('fullName')} autoComplete="name" />}
              </FormField>
              <FormField id="ship-phone" label="Phone" error={errors.phone} hint="e.g. +7 701 234 5678">
                {(a11y) => <input {...a11y} type="tel" value={address.phone} onChange={change('phone')} autoComplete="tel" />}
              </FormField>
              <FormField id="ship-city" label="City" error={errors.city}>
                {(a11y) => <input {...a11y} value={address.city} onChange={change('city')} autoComplete="address-level2" />}
              </FormField>
              <FormField id="ship-address" label="Street address" error={errors.address}>
                {(a11y) => <input {...a11y} value={address.address} onChange={change('address')} autoComplete="street-address" />}
              </FormField>
            </div>
          </section>

          <section className="panel">
            <h2>3. Promo code</h2>
            <div className="promo-row">
              <label htmlFor="promo" className="sr-only">Promo code</label>
              <input
                id="promo"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="VAULT10"
                aria-invalid={Boolean(checkout.totals.promoError)}
              />
              <button type="button" className="btn btn-outline" onClick={() => checkout.setPromoCode(promoInput)}>Apply</button>
              {checkout.promoCode && (
                <button type="button" className="btn btn-ghost" onClick={() => { checkout.setPromoCode(''); setPromoInput(''); }}>
                  Remove
                </button>
              )}
            </div>
            {checkout.totals.promoError && <p className="field-error" role="alert">{checkout.totals.promoError}</p>}
            {checkout.totals.promoLabel && <p className="field-success">✓ {checkout.totals.promoLabel}</p>}
            <details className="promo-help">
              <summary>Available codes</summary>
              <ul>
                {Object.entries(PROMO_CODES).map(([code, promo]) => (
                  <li key={code}><code>{code}</code> — {promo.label}</li>
                ))}
              </ul>
            </details>
          </section>
        </div>

        <aside className="summary-card">
          <h2>Order total</h2>
          <PriceSummary totals={checkout.totals}>
            {checkout.placeError && <div className="form-alert error" role="alert">{checkout.placeError.message}</div>}
            {!isOnline && <p className="line-warning">You are offline. Placing an order needs a connection.</p>}
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={checkout.placing || checkout.blocked || !isOnline || checkout.liveLoading}
            >
              {checkout.placing ? 'Placing order…' : `Place order · ${formatMoney(checkout.totals.total)}`}
            </button>
          </PriceSummary>
        </aside>
      </form>
    </div>
  );
}
