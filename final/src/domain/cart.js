/**
 * Cart business rules (pure functions — no React, no storage).
 *
 * @typedef {Object} CartLine
 * @property {number} productId
 * @property {number} qty        1…MAX_QTY_PER_LINE
 * @property {string} title      snapshot for display
 * @property {number} price      snapshot; checkout re-reads the live price
 * @property {string} category
 * @property {string} brand
 * @property {string|null} image  photo path (see catalogModel)
 */

export const MAX_QTY_PER_LINE = 10;

const clampQty = (qty) => Math.max(1, Math.min(MAX_QTY_PER_LINE, Math.floor(Number(qty) || 1)));

/** Product → the small snapshot stored in carts, setups, favorites and orders. */
export function toProductSnapshot(product) {
  return {
    productId: product.id,
    title: product.title,
    price: product.price,
    category: product.category,
    brand: product.brand,
    image: product.image ?? null,
    connectivity: product.connectivity || [],
  };
}

export function addLine(lines, product, qty = 1) {
  const existing = lines.find((line) => line.productId === product.id);
  if (existing) {
    return lines.map((line) =>
      line.productId === product.id ? { ...line, qty: clampQty(line.qty + qty) } : line
    );
  }
  return [...lines, { ...toProductSnapshot(product), qty: clampQty(qty) }];
}

export function setLineQty(lines, productId, qty) {
  return lines.map((line) => (line.productId === productId ? { ...line, qty: clampQty(qty) } : line));
}

export function removeLine(lines, productId) {
  return lines.filter((line) => line.productId !== productId);
}

/** Guest cart + account cart: quantities of the same product are added up. */
export function mergeLines(accountLines, guestLines) {
  return guestLines.reduce(
    (merged, guestLine) =>
      merged.some((line) => line.productId === guestLine.productId)
        ? merged.map((line) =>
            line.productId === guestLine.productId
              ? { ...line, qty: clampQty(line.qty + guestLine.qty) }
              : line
          )
        : [...merged, { ...guestLine, qty: clampQty(guestLine.qty) }],
    accountLines
  );
}

export const countUnits = (lines) => lines.reduce((sum, line) => sum + line.qty, 0);
export const sumLines = (lines) => lines.reduce((sum, line) => sum + line.price * line.qty, 0);
