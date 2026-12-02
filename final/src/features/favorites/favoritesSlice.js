import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import { createServiceThunk, toErrorPayload } from '../../app/createServiceThunk.js';
import * as userData from '../../services/userDataService.js';
import { loadUserData, userDataReceived } from '../session/sessionSlice.js';

/** FAVORITES SLICE — wishlist with an editable note and priority per product. */
const favoritesAdapter = createEntityAdapter({
  selectId: (favorite) => favorite.productId,
  sortComparer: (a, b) => b.addedAt.localeCompare(a.addedAt),
});

/** arg: product */
export const addFavorite = createServiceThunk('favorites/add', (product, { uid }) =>
  userData.addFavorite(uid, product)
);
/** arg: { productId, note, priority } */
export const updateFavorite = createServiceThunk('favorites/update', ({ productId, ...changes }, { uid }) =>
  userData.updateFavorite(uid, productId, changes)
);
/** arg: productId */
export const removeFavorite = createServiceThunk('favorites/remove', (productId, { uid }) =>
  userData.removeFavorite(uid, productId)
);

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: favoritesAdapter.getInitialState({ status: 'idle', pendingIds: [], error: null }),
  reducers: {},
  extraReducers: (builder) => {
    const startPending = (state, id) => {
      state.pendingIds.push(id);
      state.error = null;
    };
    const stopPending = (state, id) => {
      state.pendingIds = state.pendingIds.filter((pendingId) => pendingId !== id);
    };

    builder
      .addCase(loadUserData.pending, (state) => {
        favoritesAdapter.removeAll(state);
        state.status = 'loading';
      })
      .addCase(userDataReceived, (state, { payload }) => {
        favoritesAdapter.setAll(state, payload.favorites);
        state.status = 'succeeded';
      })
      .addCase(addFavorite.pending, (state, { meta }) => startPending(state, meta.arg.id))
      .addCase(addFavorite.fulfilled, (state, { payload, meta }) => {
        stopPending(state, meta.arg.id);
        favoritesAdapter.upsertOne(state, payload);
      })
      .addCase(updateFavorite.pending, (state, { meta }) => startPending(state, meta.arg.productId))
      .addCase(updateFavorite.fulfilled, (state, { payload }) => {
        stopPending(state, payload.productId);
        favoritesAdapter.updateOne(state, { id: payload.productId, changes: payload });
      })
      .addCase(removeFavorite.pending, (state, { meta }) => startPending(state, meta.arg))
      .addCase(removeFavorite.fulfilled, (state, { payload }) => {
        stopPending(state, payload);
        favoritesAdapter.removeOne(state, payload);
      });

    [addFavorite, updateFavorite, removeFavorite].forEach((thunk) => {
      builder.addCase(thunk.rejected, (state, action) => {
        const arg = action.meta.arg;
        stopPending(state, typeof arg === 'object' ? (arg.id ?? arg.productId) : arg);
        state.error = toErrorPayload(action);
      });
    });
  },
});

export const favoritesSelectors = favoritesAdapter.getSelectors((state) => state.favorites);
export default favoritesSlice.reducer;
