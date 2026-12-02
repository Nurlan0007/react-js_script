import { createSelector, createSlice } from '@reduxjs/toolkit';
import { createServiceThunk, toErrorPayload } from '../../app/createServiceThunk.js';
import { saveCart } from '../../services/userDataService.js';
import { addLine, countUnits, removeLine, setLineQty, sumLines } from '../../domain/cart.js';
import { loadUserData, userDataReceived } from '../session/sessionSlice.js';
import { placeOrder } from '../orders/ordersThunks.js';

/**
 * CART SLICE — optimistic updates:
 *   pending   → the change is applied at once (the UI reacts instantly), old lines are kept
 *   fulfilled → saved to Firestore / guest storage
 *   rejected  → the old lines are restored and the error is shown
 *
 * change = { type: 'add', product, qty } | { type: 'addMany', lines } | { type: 'setQty', productId, qty }
 *        | { type: 'remove', productId } | { type: 'clear' }
 */
export function applyCartChange(lines, change) {
  switch (change.type) {
    case 'add':
      return addLine(lines, change.product, change.qty);
    case 'addMany': // e.g. "Buy again" from an order
      return change.lines.reduce((acc, line) => addLine(acc, { ...line, id: line.productId }, line.qty), lines);
    case 'setQty':
      return setLineQty(lines, change.productId, change.qty);
    case 'remove':
      return removeLine(lines, change.productId);
    case 'clear':
      return [];
    default:
      return lines;
  }
}

export const updateCart = createServiceThunk('cart/update', (_change, { uid, getState }) =>
  // The pending reducer already applied the change, so the state holds the new lines.
  saveCart(uid, getState().cart.items)
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], status: 'idle', saving: 0, rollback: null, error: null },
  reducers: {
    cartErrorCleared(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserData.pending, (state) => {
        state.items = [];
        state.status = 'loading';
        state.error = null;
      })
      .addCase(userDataReceived, (state, { payload }) => {
        state.items = payload.cart;
        state.status = 'succeeded';
      })
      .addCase(loadUserData.rejected, (state) => {
        state.status = 'failed';
      })
      .addCase(updateCart.pending, (state, { meta }) => {
        if (state.saving === 0) state.rollback = state.items;
        state.saving += 1;
        state.items = applyCartChange(state.items, meta.arg);
        state.error = null;
      })
      .addCase(updateCart.fulfilled, (state) => {
        state.saving -= 1;
        if (state.saving === 0) state.rollback = null;
      })
      .addCase(updateCart.rejected, (state, action) => {
        state.saving -= 1;
        if (state.rollback) state.items = state.rollback;
        state.rollback = null;
        state.error = toErrorPayload(action);
      })
      .addCase(placeOrder.fulfilled, (state, { payload }) => {
        if (payload.source === 'cart') state.items = [];
      });
  },
});

export const { cartErrorCleared } = cartSlice.actions;

export const selectCart = (state) => state.cart;
export const selectCartItems = (state) => state.cart.items;
export const selectCartSummary = createSelector([selectCartItems], (items) => ({
  units: countUnits(items),
  subtotal: sumLines(items),
}));
export const selectCartQtyById = createSelector([selectCartItems], (items) =>
  Object.fromEntries(items.map((line) => [line.productId, line.qty]))
);

export default cartSlice.reducer;
