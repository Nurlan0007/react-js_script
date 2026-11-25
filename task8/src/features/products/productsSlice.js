import {
  createEntityAdapter,
  createSlice,
  isFulfilled,
  isPending,
  isRejected,
} from '@reduxjs/toolkit';
import {
  createRequestState,
  isStaleResponse,
  requestFailed,
  requestPending,
  requestSucceeded,
} from '../../app/requestState.js';
import {
  fetchProducts,
  fetchProductById,
  fetchDashboard,
  createProduct,
  updateProduct,
  deleteProduct,
  resetCatalog,
} from './productsThunks.js';

/**
 * PRODUCTS SLICE: the only place where product objects are stored (`entities`).
 * The catalog list, the details page and the dashboard keep only ids, so a product is
 * never duplicated and an edit is visible everywhere.
 */
const productsAdapter = createEntityAdapter();

const initialState = productsAdapter.getInitialState({
  list: { ...createRequestState(), ids: [], total: 0, page: 1, totalPages: 1 },
  mutation: { pendingCount: 0, error: null },
});

const mutations = [createProduct, updateProduct, deleteProduct, resetCatalog];

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    mutationErrorCleared(state) {
      state.mutation.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Catalog list
      .addCase(fetchProducts.pending, (state, { meta }) => {
        requestPending(state.list, meta.arg.key, meta.requestId);
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        if (isStaleResponse(state.list, action)) return;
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

      // Products loaded by the other features are stored here too
      .addCase(fetchProductById.fulfilled, (state, { payload }) => {
        productsAdapter.upsertMany(state, [payload.item, ...payload.relatedItems]);
      })
      .addCase(fetchDashboard.fulfilled, (state, { payload }) => {
        productsAdapter.upsertMany(state, payload.items);
      })

      // Mutations
      .addCase(createProduct.fulfilled, productsAdapter.addOne)
      .addCase(updateProduct.fulfilled, productsAdapter.upsertOne)
      .addCase(deleteProduct.fulfilled, (state, { payload }) => {
        productsAdapter.removeOne(state, payload.deletedId);
      })
      .addCase(resetCatalog.fulfilled, productsAdapter.setAll)
      .addMatcher(isPending(...mutations), (state) => {
        state.mutation.pendingCount += 1;
        state.mutation.error = null;
      })
      .addMatcher(isFulfilled(...mutations), (state) => {
        state.mutation.pendingCount -= 1;
      })
      .addMatcher(isRejected(...mutations), (state, action) => {
        state.mutation.pendingCount -= 1;
        state.mutation.error = action.payload ?? { message: action.error.message, code: 'ERROR' };
      });
  },
});

export const { mutationErrorCleared } = productsSlice.actions;
export const productsEntitySelectors = productsAdapter.getSelectors((state) => state.products);
export default productsSlice.reducer;
