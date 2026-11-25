import { createSlice } from '@reduxjs/toolkit';
import {
  createRequestState,
  isStaleResponse,
  requestFailed,
  requestPending,
  requestSucceeded,
} from '../../app/requestState.js';
import { deleteProduct, fetchProductById } from '../products/productsThunks.js';

/**
 * PRODUCT DETAILS SLICE: which product is opened and which products are related to it.
 * The product objects themselves are in the products slice.
 */
const initialState = { ...createRequestState(), itemId: null, relatedIds: [] };

const productDetailsSlice = createSlice({
  name: 'productDetails',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductById.pending, (state, { meta }) => {
        requestPending(state, String(meta.arg.id), meta.requestId);
        if (state.status === 'loading') {
          state.itemId = null;
          state.relatedIds = [];
        }
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        if (isStaleResponse(state, action)) return;
        const { item, relatedItems, cacheMeta } = action.payload;
        requestSucceeded(state, cacheMeta);
        state.itemId = item.id;
        state.relatedIds = relatedItems.map((related) => related.id);
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        if (isStaleResponse(state, action)) return;
        requestFailed(state, action);
      })
      // The opened product was deleted: forget it
      .addCase(deleteProduct.fulfilled, (state, { payload }) =>
        state.itemId === payload.deletedId ? initialState : state
      );
  },
});

export default productDetailsSlice.reducer;
