import { createAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { loadCart, loadFavorites, mergeGuestDataIntoAccount } from '../../services/userDataService.js';
import { listSetups } from '../../services/setupsService.js';
import { listOrders } from '../../services/ordersService.js';

/**
 * SESSION SLICE: whose data is in the store (uid or null for a guest).
 *
 * When the signed-in user changes, loadUserData(uid):
 *   1. pending   → every user-data slice is emptied at once (no data of the previous user
 *                  is ever shown to the next one)
 *   2. merges the guest cart / favorites into the account
 *   3. loads cart, favorites, setups and orders in parallel
 *   4. dispatches userDataReceived — only if this is still the newest load
 *      (a fast logout → login cannot be overwritten by an older, slower response)
 */
export const userDataReceived = createAction('session/userDataReceived');

export const loadUserData = createAsyncThunk(
  'session/loadUserData',
  async (uid, { dispatch, getState, requestId, rejectWithValue }) => {
    try {
      const { mergedItems } = uid ? await mergeGuestDataIntoAccount(uid) : { mergedItems: 0 };
      const [cart, favorites, setups, orders] = await Promise.all([
        loadCart(uid),
        loadFavorites(uid),
        uid ? listSetups(uid) : [],
        uid ? listOrders(uid) : [],
      ]);
      if (getState().session.requestId !== requestId) return { stale: true };
      dispatch(userDataReceived({ uid, cart, favorites, setups, orders }));
      return { mergedItems };
    } catch (err) {
      return rejectWithValue({ message: err.message, code: err.code || 'ERROR' });
    }
  }
);

const sessionSlice = createSlice({
  name: 'session',
  initialState: { uid: null, status: 'idle', requestId: null, error: null, mergedItems: 0 },
  reducers: {
    mergeNoticeDismissed(state) {
      state.mergedItems = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserData.pending, (state, { meta }) => {
        state.uid = meta.arg;
        state.status = 'loading';
        state.requestId = meta.requestId;
        state.error = null;
      })
      .addCase(loadUserData.fulfilled, (state, { meta, payload }) => {
        if (state.requestId !== meta.requestId || payload.stale) return;
        state.status = 'ready';
        state.mergedItems = payload.mergedItems;
      })
      .addCase(loadUserData.rejected, (state, { meta, payload }) => {
        if (state.requestId !== meta.requestId) return;
        state.status = 'failed';
        state.error = payload ?? { message: 'Could not load your data.' };
      });
  },
});

export const { mergeNoticeDismissed } = sessionSlice.actions;
export const selectSession = (state) => state.session;
export const selectUid = (state) => state.session.uid;
export default sessionSlice.reducer;
