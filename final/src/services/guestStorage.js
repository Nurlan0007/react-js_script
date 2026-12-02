/**
 * Temporary data of a guest (not signed in): cart and favorites in localStorage.
 * When the guest signs in, the data is merged into their Firestore account and removed here.
 * This is the only module that touches localStorage for user data.
 */
const KEYS = {
  cart: 'techvault_guest_cart_v1',
  favorites: 'techvault_guest_favorites_v1',
};

function read(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked (private mode) — the guest data simply is not kept
  }
}

export const guestStorage = {
  readCart: () => read(KEYS.cart),
  writeCart: (items) => write(KEYS.cart, items),
  readFavorites: () => read(KEYS.favorites),
  writeFavorites: (favorites) => write(KEYS.favorites, favorites),
  clear() {
    window.localStorage.removeItem(KEYS.cart);
    window.localStorage.removeItem(KEYS.favorites);
  },
};
