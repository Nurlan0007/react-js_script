import { configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice.js';
import productDetailsReducer from '../features/productDetails/productDetailsSlice.js';
import dashboardReducer from '../features/dashboard/dashboardSlice.js';
import sessionReducer from '../features/session/sessionSlice.js';
import cartReducer from '../features/cart/cartSlice.js';
import favoritesReducer from '../features/favorites/favoritesSlice.js';
import setupsReducer from '../features/setups/setupsSlice.js';
import ordersReducer from '../features/orders/ordersSlice.js';

/**
 * The single Redux store.
 *
 *   catalog data   products · productDetails · dashboard   (fake REST API, query cache)
 *   user data      session · cart · favorites · setups · orders   (Firestore / guest storage)
 *
 * Not in Redux on purpose: the auth user (AuthContext), catalog filters (URL query string),
 * form inputs, modals and toasts (local component state / ToastContext).
 */
export const store = configureStore({
  reducer: {
    products: productsReducer,
    productDetails: productDetailsReducer,
    dashboard: dashboardReducer,
    session: sessionReducer,
    cart: cartReducer,
    favorites: favoritesReducer,
    setups: setupsReducer,
    orders: ordersReducer,
  },
});

export default store;
