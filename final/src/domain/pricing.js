/**
 * Checkout pricing rules (pure functions). The same function runs in the checkout page
 * (preview) and inside the order transaction (final numbers), so they always agree.
 */

export const TAX_RATE = 0.12; // VAT
export const FREE_SHIPPING_FROM = 500;
export const SHIPPING_FEE = 25;

/**
 * Promo codes. `appliesTo` limits a code to orders created from a Setup.
 * @type {Record<string, {label: string, percent?: number, freeShipping?: boolean, minSubtotal?: number, appliesTo?: 'setup'}>}
 */
export const PROMO_CODES = {
  VAULT10: { label: '10% off any order', percent: 10 },
  SETUP15: { label: '15% off when you buy a whole Setup', percent: 15, appliesTo: 'setup' },
  FREESHIP: { label: 'Free shipping', freeShipping: true },
  BIGDESK: { label: '20% off orders over $3,000', percent: 20, minSubtotal: 3000 },
};

const roundMoney = (value) => Math.round(value * 100) / 100;

/** Returns { promo, error } for a typed code. */
export function validatePromo(code, { subtotal, source }) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return { promo: null, error: null };
  const promo = PROMO_CODES[normalized];
  if (!promo) return { promo: null, error: 'This promo code does not exist.' };
  if (promo.appliesTo === 'setup' && source !== 'setup') {
    return { promo: null, error: 'SETUP15 works only when you check out a whole Setup.' };
  }
  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    return { promo: null, error: `This code needs a subtotal of at least $${promo.minSubtotal.toLocaleString()}.` };
  }
  return { promo: { code: normalized, ...promo }, error: null };
}

/**
 * @param {{price:number, qty:number}[]} lines
 * @param {{promoCode?: string, source?: 'cart'|'setup'}} options
 */
export function calculateTotals(lines, { promoCode = '', source = 'cart' } = {}) {
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.price * line.qty, 0));
  const { promo, error: promoError } = validatePromo(promoCode, { subtotal, source });
  const discount = roundMoney(promo?.percent ? (subtotal * promo.percent) / 100 : 0);
  const afterDiscount = subtotal - discount;
  const shipping =
    lines.length === 0 || promo?.freeShipping || afterDiscount >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  const tax = roundMoney(afterDiscount * TAX_RATE);
  return {
    subtotal,
    discount,
    promoCode: promo?.code ?? null,
    promoLabel: promo?.label ?? null,
    promoError,
    shipping,
    tax,
    total: roundMoney(afterDiscount + shipping + tax),
  };
}

/** $1,299 for whole numbers, $266.80 otherwise. */
export function formatMoney(value) {
  const number = Number(value || 0);
  const digits = Number.isInteger(number) ? 0 : 2;
  return `$${number.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
