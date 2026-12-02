/**
 * Orders — the custom business operation that connects Products and Setups.
 *
 *   users/{uid}/orders/{orderId} = Order
 *
 * placeOrder() runs in ONE transaction:
 *   1. read the inventory of every product in the order
 *   2. check live stock (baseStock − sold) and recalculate prices / promo on fresh data
 *   3. increase `sold` in inventory, create the order, empty the cart (if bought from the cart)
 * If any step fails nothing is written. Afterwards the products cache is invalidated, so
 * the catalog immediately shows the new stock.
 *
 * cancelOrder() returns the units to inventory, also in one transaction.
 *
 * @typedef {Object} Order
 * @property {string} id
 * @property {string} number            e.g. "TV-20261202-4831"
 * @property {import('../domain/cart.js').CartLine[]} items   prices at purchase time
 * @property {'cart'|'setup'} source
 * @property {string|null} setupId
 * @property {string|null} setupName
 * @property {ReturnType<import('../domain/pricing.js').calculateTotals>} pricing
 * @property {{fullName:string, phone:string, city:string, address:string}} shippingAddress
 * @property {'active'|'cancelled'} status   stage (placed → delivered) is derived from createdAt
 * @property {string} createdAt
 * @property {string|null} cancelledAt
 */
import { BackendError, database } from './backend/database.js';
import { inventoryPath } from './inventoryService.js';
import { fetchProductsByIds, invalidateProducts } from './productsApi.js';
import { cartPath } from './userDataService.js';
import { calculateTotals } from '../domain/pricing.js';
import { getOrderProgress } from '../domain/orderStatus.js';

const ordersPath = (uid) => `users/${uid}/orders`;
const orderPath = (uid, id) => `${ordersPath(uid)}/${id}`;

function requireUser(uid) {
  if (!uid) throw new BackendError('Sign in to place and view orders.', 'UNAUTHENTICATED');
}

function makeOrderNumber(date) {
  const day = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `TV-${day}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function validateShippingAddress(address) {
  const errors = {};
  if (String(address.fullName || '').trim().length < 3) errors.fullName = 'Enter the full name of the receiver.';
  if (!/^\+?[\d\s()-]{7,20}$/.test(String(address.phone || '').trim())) errors.phone = 'Enter a valid phone number.';
  if (String(address.city || '').trim().length < 2) errors.city = 'Enter a city.';
  if (String(address.address || '').trim().length < 5) errors.address = 'Enter a street address.';
  return errors;
}

export async function listOrders(uid) {
  requireUser(uid);
  return database.list(ordersPath(uid), { orderByField: 'createdAt' });
}

/**
 * @param {string} uid
 * @param {{ lines: import('../domain/cart.js').CartLine[], source: 'cart'|'setup',
 *           setup?: {id:string, name:string}|null, promoCode?: string, shippingAddress: object }} input
 */
export async function placeOrder(uid, { lines, source, setup = null, promoCode = '', shippingAddress }) {
  requireUser(uid);
  if (!lines.length) throw new BackendError('There is nothing to order.', 'EMPTY');
  const addressErrors = validateShippingAddress(shippingAddress);
  if (Object.keys(addressErrors).length > 0) {
    throw Object.assign(new BackendError(Object.values(addressErrors)[0], 'VALIDATION'), { fields: addressErrors });
  }

  // Fresh product data (skip the cache): current prices and base stock.
  const { items: products } = await fetchProductsByIds(lines.map((l) => l.productId), { forceRefresh: true });
  const productsById = Object.fromEntries(products.map((p) => [p.id, p]));
  const orderId = database.newId(ordersPath(uid));

  const order = await database.transaction(async (tx) => {
    // Firestore rule: all reads before any write.
    const inventory = await Promise.all(lines.map((line) => tx.get(inventoryPath(line.productId))));

    const problems = [];
    const pricedLines = lines.map((line, index) => {
      const product = productsById[line.productId];
      if (!product) {
        problems.push(`${line.title} is no longer sold`);
        return line;
      }
      const available = product.baseStock - (inventory[index]?.sold || 0);
      if (line.qty > available) {
        problems.push(available > 0 ? `${product.title}: only ${available} left` : `${product.title} is sold out`);
      }
      return { ...line, title: product.title, price: product.price, category: product.category, image: product.image ?? null };
    });
    if (problems.length > 0) throw new BackendError(`Not enough stock — ${problems.join('; ')}.`, 'OUT_OF_STOCK');

    const pricing = calculateTotals(pricedLines, { promoCode, source });
    if (promoCode && pricing.promoError) throw new BackendError(pricing.promoError, 'INVALID_PROMO');

    const createdAt = new Date();
    const timestamp = createdAt.toISOString();
    lines.forEach((line, index) => {
      tx.set(inventoryPath(line.productId), {
        sold: (inventory[index]?.sold || 0) + line.qty,
        updatedAt: timestamp,
      });
    });

    const newOrder = {
      number: makeOrderNumber(createdAt),
      items: pricedLines.map(({ connectivity, ...line }) => line),
      source,
      setupId: setup?.id ?? null,
      setupName: setup?.name ?? null,
      pricing,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        city: shippingAddress.city.trim(),
        address: shippingAddress.address.trim(),
      },
      status: 'active',
      createdAt: timestamp,
      cancelledAt: null,
    };
    tx.set(orderPath(uid, orderId), newOrder);
    if (source === 'cart') tx.set(cartPath(uid), { items: [], updatedAt: timestamp });
    return { id: orderId, ...newOrder };
  });

  invalidateProducts(); // stock changed → cached catalog pages are outdated
  return order;
}

export async function cancelOrder(uid, orderId) {
  requireUser(uid);
  const cancelled = await database.transaction(async (tx) => {
    const order = await tx.get(orderPath(uid, orderId));
    if (!order) throw new BackendError('Order not found.', 'NOT_FOUND');
    if (!getOrderProgress(order).cancellable) {
      throw new BackendError('This order has already shipped and can no longer be cancelled.', 'NOT_CANCELLABLE');
    }
    const inventory = await Promise.all(order.items.map((line) => tx.get(inventoryPath(line.productId))));
    const timestamp = new Date().toISOString();
    order.items.forEach((line, index) => {
      tx.set(inventoryPath(line.productId), {
        sold: Math.max(0, (inventory[index]?.sold || 0) - line.qty),
        updatedAt: timestamp,
      });
    });
    tx.update(orderPath(uid, orderId), { status: 'cancelled', cancelledAt: timestamp });
    return { ...order, status: 'cancelled', cancelledAt: timestamp };
  });
  invalidateProducts();
  return cancelled;
}
