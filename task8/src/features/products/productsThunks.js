import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  fetchItems,
  fetchItemById,
  fetchAllItemsForDashboard,
  createItem,
  updateItem,
  deleteItem,
  resetCatalogToDefault,
} from '../../services/service.js';

/**
 * All async operations of the catalog. Thunks only call the API service and pass the
 * result to the slices; they never touch fetch() or localStorage themselves.
 */

/**
 * Wraps a service call. Errors are converted to plain objects because Redux state must be
 * serializable, and the `code` is kept so the UI can tell 400 from 404.
 */
function createServiceThunk(type, callService) {
  return createAsyncThunk(type, async (arg, { signal, rejectWithValue }) => {
    try {
      return await callService(arg, signal);
    } catch (err) {
      return rejectWithValue({
        message: err.message || 'Unexpected error. Please try again.',
        code: err.code || 'ERROR',
      });
    }
  });
}

/* ------------------------------- Fetching -------------------------------- */

/** arg: { key, params, forceRefresh } */
export const fetchProducts = createServiceThunk(
  'products/fetchList',
  ({ params, forceRefresh = false }, signal) => fetchItems(params, { signal, forceRefresh })
);

/** arg: { id, forceRefresh } */
export const fetchProductById = createServiceThunk(
  'productDetails/fetchById',
  ({ id, forceRefresh = false }, signal) => fetchItemById(id, { signal, forceRefresh })
);

/** arg: { forceRefresh } */
export const fetchDashboard = createServiceThunk(
  'dashboard/fetchAll',
  ({ forceRefresh = false }, signal) => fetchAllItemsForDashboard({ signal, forceRefresh })
);

/* ------------------------------- Mutations ------------------------------- */

export const createProduct = createServiceThunk('products/create', (payload) =>
  createItem(payload)
);

/** arg: { id, updates } */
export const updateProduct = createServiceThunk('products/update', ({ id, updates }) =>
  updateItem(id, updates)
);

export const deleteProduct = createServiceThunk('products/delete', (id) => deleteItem(id));

export const resetCatalog = createServiceThunk('products/reset', () => resetCatalogToDefault());
