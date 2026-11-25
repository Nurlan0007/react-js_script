import { configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice.js';
import productDetailsReducer from '../features/productDetails/productDetailsSlice.js';
import dashboardReducer from '../features/dashboard/dashboardSlice.js';

/** The single Redux store of the application. */
export const store = configureStore({
  reducer: {
    products: productsReducer,
    productDetails: productDetailsReducer,
    dashboard: dashboardReducer,
  },
});

export default store;
