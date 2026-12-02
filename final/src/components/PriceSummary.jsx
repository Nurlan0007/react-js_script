import { formatMoney, FREE_SHIPPING_FROM } from '../domain/pricing.js';

/** Totals block shared by the cart, checkout and order details. */
export default function PriceSummary({ totals, children }) {
  return (
    <div className="price-summary">
      <dl>
        <div><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
        {totals.discount > 0 && (
          <div className="discount-row"><dt>Discount {totals.promoCode && `(${totals.promoCode})`}</dt><dd>−{formatMoney(totals.discount)}</dd></div>
        )}
        <div>
          <dt>Shipping</dt>
          <dd>{totals.shipping === 0 ? 'Free' : formatMoney(totals.shipping)}</dd>
        </div>
        <div><dt>VAT 12%</dt><dd>{formatMoney(totals.tax)}</dd></div>
        <div className="total-row"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div>
      </dl>
      {totals.shipping > 0 && (
        <p className="muted small">Free shipping on orders over {formatMoney(FREE_SHIPPING_FROM)}.</p>
      )}
      {children}
    </div>
  );
}
