import { createSlice } from '@reduxjs/toolkit';
import {
  createRequestState,
  isStaleResponse,
  requestFailed,
  requestPending,
  requestSucceeded,
} from '../../app/requestState.js';
import { fetchDashboard } from '../products/productsThunks.js';

export const DASHBOARD_KEY = 'all';

/**
 * DASHBOARD SLICE: ids of all products used in the analytics.
 * KPI numbers are not stored: they are calculated by memoized selectors.
 */
const initialState = { ...createRequestState(), ids: [] };

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state, { meta }) => {
        requestPending(state, DASHBOARD_KEY, meta.requestId);
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        if (isStaleResponse(state, action)) return;
        requestSucceeded(state, action.payload.cacheMeta);
        state.ids = action.payload.items.map((item) => item.id);
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        if (isStaleResponse(state, action)) return;
        requestFailed(state, action);
      });
  },
});

export default dashboardSlice.reducer;
