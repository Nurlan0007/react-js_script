import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import {
  createRequestState,
  isStaleResponse,
  requestFailed,
  requestPending,
  requestSucceeded,
} from '../../app/requestState.js';
import { fetchDashboard, fetchProductById, fetchProducts } from './productsThunks.js';
import { cancelOrder, placeOrder } from '../orders/ordersThunks.js';
import { deriveStatus } from '../../services/api/catalogModel.js';

/**
 * PRODUCTS SLICE: the only place where product objects are stored (`entities`).
 * The catalog list, the details page and the dashboard keep only ids, so a product is
 * never duplicated and a stock change after an order is visible everywhere.
 */
const productsAdapter = createEntityAdapter();

const initialState = productsAdapter.getInitialState({
  list: { ...createRequestState(), ids: [], total: 0, page: 1, totalPages: 1 },
});

/** Changes the stock of loaded products right after an order (the API is refetched too). */
function adjustStock(state, lines, direction) {
  lines.forEach((line) => {
    const product = state.entities[line.productId];
    if (!product) return;
    product.stock = Math.max(0, product.stock + direction * line.qty);
    product.availabilityStatus = deriveStatus(product.stock);
  });
}

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, { meta }) => {
        requestPending(state.list, meta.arg.key, meta.requestId);
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        if (isStaleResponse(state.list, action)) return; // an older request answered late
        const { items, total, page, totalPages, cacheMeta } = action.payload;
        productsAdapter.upsertMany(state, items);
        requestSucceeded(state.list, cacheMeta);
        state.list.ids = items.map((item) => item.id);
        state.list.total = total;
        state.list.page = page;
        state.list.totalPages = totalPages;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (isStaleResponse(state.list, action)) return;
        requestFailed(state.list, action);
      })
      .addCase(fetchProductById.fulfilled, (state, { payload }) => {
        productsAdapter.upsertMany(state, [payload.item, ...payload.relatedItems]);
      })
      .addCase(fetchDashboard.fulfilled, (state, { payload }) => {
        productsAdapter.upsertMany(state, payload.items);
      })
      .addCase(placeOrder.fulfilled, (state, { payload }) => adjustStock(state, payload.items, -1))
      .addCase(cancelOrder.fulfilled, (state, { payload }) => adjustStock(state, payload.items, +1));
  },
});

export const productsEntitySelectors = productsAdapter.getSelectors((state) => state.products);
export default productsSlice.reducer;
