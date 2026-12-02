import { createServiceThunk } from '../../app/createServiceThunk.js';
import { fetchAllProducts, fetchProductById as fetchOne, fetchProducts as fetchList } from '../../services/productsApi.js';

/**
 * Catalog thunks. They only call the products service; caching, query strings and the
 * fake API live in src/services.
 */

/** arg: { key, params, forceRefresh } — key = query string of the catalog page */
export const fetchProducts = createServiceThunk('products/fetchList', ({ params, forceRefresh = false }, { signal }) =>
  fetchList(params, { signal, forceRefresh })
);

/** arg: { id, forceRefresh } */
export const fetchProductById = createServiceThunk('productDetails/fetchById', ({ id, forceRefresh = false }, { signal }) =>
  fetchOne(id, { signal, forceRefresh })
);

/** arg: { forceRefresh } */
export const fetchDashboard = createServiceThunk('dashboard/fetchAll', ({ forceRefresh = false }, { signal }) =>
  fetchAllProducts({ signal, forceRefresh })
);
