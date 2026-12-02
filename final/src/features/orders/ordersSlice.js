import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import { toErrorPayload } from '../../app/createServiceThunk.js';
import { loadUserData, userDataReceived } from '../session/sessionSlice.js';
import { cancelOrder, fetchOrders, placeOrder } from './ordersThunks.js';

/** ORDERS SLICE — the signed-in user's purchase history, newest first. */
const ordersAdapter = createEntityAdapter({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
});

const initialState = ordersAdapter.getInitialState({
  status: 'idle',
  error: null,
  placing: false,
  placeError: null,
  cancellingId: null,
  cancelError: null,
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    orderErrorsCleared(state) {
      state.placeError = null;
      state.cancelError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserData.pending, (state) => {
        ordersAdapter.removeAll(state);
        state.status = 'loading';
      })
      .addCase(userDataReceived, (state, { payload }) => {
        ordersAdapter.setAll(state, payload.orders);
        state.status = 'succeeded';
      })
      .addCase(fetchOrders.pending, (state) => {
        state.status = state.ids.length ? 'refreshing' : 'loading';
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, { payload }) => {
        ordersAdapter.setAll(state, payload);
        state.status = 'succeeded';
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.status = 'failed';
        state.error = toErrorPayload(action);
      })
      .addCase(placeOrder.pending, (state) => {
        state.placing = true;
        state.placeError = null;
      })
      .addCase(placeOrder.fulfilled, (state, { payload }) => {
        state.placing = false;
        ordersAdapter.addOne(state, payload);
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.placing = false;
        state.placeError = toErrorPayload(action);
      })
      .addCase(cancelOrder.pending, (state, { meta }) => {
        state.cancellingId = meta.arg;
        state.cancelError = null;
      })
      .addCase(cancelOrder.fulfilled, (state, { payload }) => {
        state.cancellingId = null;
        ordersAdapter.upsertOne(state, payload);
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.cancellingId = null;
        state.cancelError = toErrorPayload(action);
      });
  },
});

export const { orderErrorsCleared } = ordersSlice.actions;
export const ordersSelectors = ordersAdapter.getSelectors((state) => state.orders);
export default ordersSlice.reducer;
