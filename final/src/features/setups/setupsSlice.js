import { createEntityAdapter, createSlice, isFulfilled, isPending, isRejected } from '@reduxjs/toolkit';
import { createServiceThunk, toErrorPayload } from '../../app/createServiceThunk.js';
import * as setupsService from '../../services/setupsService.js';
import { addLine } from '../../domain/cart.js';
import { loadUserData, userDataReceived } from '../session/sessionSlice.js';

/** SETUPS SLICE — the secondary entity (Create / Read / Update / Delete). */
const setupsAdapter = createEntityAdapter({
  sortComparer: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
});

export const fetchSetups = createServiceThunk('setups/fetch', (_arg, { uid }) => setupsService.listSetups(uid));

/** arg: form values { name, purpose, budget, notes, items? } */
export const createSetup = createServiceThunk('setups/create', (values, { uid }) =>
  setupsService.createSetup(uid, values)
);

/** arg: { id, changes } — changes may include form fields and/or items */
export const updateSetup = createServiceThunk('setups/update', ({ id, changes }, { uid, getState }) => {
  const current = getState().setups.entities[id];
  if (!current) throw Object.assign(new Error('Setup not found.'), { code: 'NOT_FOUND' });
  return setupsService.updateSetup(uid, current, changes);
});

/** arg: { id, product, qty } — adds a catalog product to a setup */
export const addProductToSetup = createServiceThunk('setups/addProduct', ({ id, product, qty = 1 }, { uid, getState }) => {
  const current = getState().setups.entities[id];
  if (!current) throw Object.assign(new Error('Setup not found.'), { code: 'NOT_FOUND' });
  return setupsService.updateSetup(uid, current, { items: addLine(current.items, product, qty) });
});

/** arg: id */
export const deleteSetup = createServiceThunk('setups/delete', (id, { uid }) => setupsService.deleteSetup(uid, id));

const mutations = [createSetup, updateSetup, addProductToSetup, deleteSetup];

const setupsSlice = createSlice({
  name: 'setups',
  initialState: setupsAdapter.getInitialState({
    status: 'idle',
    error: null,
    mutation: { status: 'idle', type: null, error: null },
  }),
  reducers: {
    setupMutationReset(state) {
      state.mutation = { status: 'idle', type: null, error: null };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserData.pending, (state) => {
        setupsAdapter.removeAll(state);
        state.status = 'loading';
      })
      .addCase(userDataReceived, (state, { payload }) => {
        setupsAdapter.setAll(state, payload.setups);
        state.status = 'succeeded';
      })
      .addCase(fetchSetups.pending, (state) => {
        state.status = state.ids.length ? 'refreshing' : 'loading';
        state.error = null;
      })
      .addCase(fetchSetups.fulfilled, (state, { payload }) => {
        setupsAdapter.setAll(state, payload);
        state.status = 'succeeded';
      })
      .addCase(fetchSetups.rejected, (state, action) => {
        state.status = 'failed';
        state.error = toErrorPayload(action);
      })
      .addCase(createSetup.fulfilled, setupsAdapter.addOne)
      .addCase(updateSetup.fulfilled, setupsAdapter.setOne)
      .addCase(addProductToSetup.fulfilled, setupsAdapter.setOne)
      .addCase(deleteSetup.fulfilled, setupsAdapter.removeOne)
      // Shared status of every create / update / delete
      .addMatcher(isPending(...mutations), (state, action) => {
        state.mutation = { status: 'pending', type: action.type, error: null };
      })
      .addMatcher(isFulfilled(...mutations), (state, action) => {
        state.mutation = { status: 'succeeded', type: action.type, error: null };
      })
      .addMatcher(isRejected(...mutations), (state, action) => {
        state.mutation = { status: 'failed', type: action.type, error: toErrorPayload(action) };
      });
  },
});

export const { setupMutationReset } = setupsSlice.actions;
export const setupsSelectors = setupsAdapter.getSelectors((state) => state.setups);
export default setupsSlice.reducer;
