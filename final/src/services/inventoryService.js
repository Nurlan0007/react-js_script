/**
 * Live stock. The product "database" (public/api/products.json) holds the base stock;
 * Firestore collection `inventory` holds how many units were sold:
 *
 *   inventory/{productId} = { sold: number, updatedAt: ISO string }
 *
 * live stock = base stock − sold. Checkout and order cancellation change `sold` inside a
 * transaction (see ordersService), so two buyers can never take the same last unit.
 */
import { database } from './backend/database.js';

export const inventoryPath = (productId) => `inventory/${productId}`;

/** Returns { [productId]: sold }. Fails soft: without the backend the base stock is used. */
export async function fetchSoldUnits() {
  try {
    const docs = await database.list('inventory');
    return Object.fromEntries(docs.map((d) => [Number(d.id), Number(d.sold) || 0]));
  } catch (err) {
    console.warn('[inventory] using base stock:', err.message);
    return {};
  }
}
