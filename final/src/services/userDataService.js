/**
 * Personal data of a user: cart and favorites.
 *
 * Signed in  → Firestore   users/{uid}/cart/current            { items: CartLine[], updatedAt }
 *                          users/{uid}/favorites/{productId}   Favorite
 * Guest      → localStorage (guestStorage), merged into the account on sign-in.
 *
 * Firestore security rules (firestore.rules) allow a user to read and write only
 * documents under users/{their own uid}, so nobody can read another user's data even
 * with a modified client.
 *
 * @typedef {Object} Favorite
 * @property {number} productId
 * @property {string} title
 * @property {number} price      price when it was saved (to show "price dropped")
 * @property {string} category
 * @property {string} brand
 * @property {string} note       user's own note, editable
 * @property {'must-have'|'nice-to-have'|'someday'} priority  editable
 * @property {string} addedAt
 */
import { database } from './backend/database.js';
import { guestStorage } from './guestStorage.js';
import { mergeLines, toProductSnapshot } from '../domain/cart.js';

export const cartPath = (uid) => `users/${uid}/cart/current`;
const favoritesPath = (uid) => `users/${uid}/favorites`;
const favoritePath = (uid, productId) => `${favoritesPath(uid)}/${productId}`;

export const FAVORITE_PRIORITIES = {
  'must-have': 'Must have',
  'nice-to-have': 'Nice to have',
  someday: 'Someday',
};

const now = () => new Date().toISOString();

/* ---------------------------------- Cart ----------------------------------- */

export async function loadCart(uid) {
  if (!uid) return guestStorage.readCart();
  const doc = await database.get(cartPath(uid));
  return doc?.items ?? [];
}

export async function saveCart(uid, items) {
  if (!uid) guestStorage.writeCart(items);
  else await database.set(cartPath(uid), { items, updatedAt: now() });
  return items;
}

/* -------------------------------- Favorites -------------------------------- */

export async function loadFavorites(uid) {
  if (!uid) return guestStorage.readFavorites();
  return database.list(favoritesPath(uid), { orderByField: 'addedAt' });
}

export async function addFavorite(uid, product) {
  const { connectivity, ...snapshot } = toProductSnapshot(product);
  const favorite = { ...snapshot, note: '', priority: 'nice-to-have', addedAt: now() };
  if (!uid) {
    const others = guestStorage.readFavorites().filter((f) => f.productId !== product.id);
    guestStorage.writeFavorites([favorite, ...others]);
  } else {
    await database.set(favoritePath(uid, product.id), favorite);
  }
  return favorite;
}

export async function updateFavorite(uid, productId, changes) {
  const allowed = {
    note: String(changes.note ?? '').slice(0, 200),
    priority: FAVORITE_PRIORITIES[changes.priority] ? changes.priority : 'nice-to-have',
  };
  if (!uid) {
    guestStorage.writeFavorites(
      guestStorage.readFavorites().map((f) => (f.productId === productId ? { ...f, ...allowed } : f))
    );
  } else {
    await database.update(favoritePath(uid, productId), allowed);
  }
  return { productId, ...allowed };
}

export async function removeFavorite(uid, productId) {
  if (!uid) guestStorage.writeFavorites(guestStorage.readFavorites().filter((f) => f.productId !== productId));
  else await database.remove(favoritePath(uid, productId));
  return productId;
}

/* --------------------------- Guest → account merge -------------------------- */

/** Moves the guest cart and favorites into the account, then clears the guest copy. */
export async function mergeGuestDataIntoAccount(uid) {
  const guestCart = guestStorage.readCart();
  const guestFavorites = guestStorage.readFavorites();
  if (guestCart.length === 0 && guestFavorites.length === 0) return { mergedItems: 0 };

  if (guestCart.length > 0) {
    const accountCart = await loadCart(uid);
    await saveCart(uid, mergeLines(accountCart, guestCart));
  }
  await Promise.all(
    guestFavorites.map((favorite) => database.set(favoritePath(uid, favorite.productId), favorite))
  );
  guestStorage.clear();
  return { mergedItems: guestCart.length + guestFavorites.length };
}
