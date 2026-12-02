/**
 * Client-side products service: builds API URLs, calls the fake REST API and caches the
 * answers in the QueryCacheService under structured keys:
 *
 *   ['products', 'list', {params}]   catalog pages
 *   ['products', 'detail', {id}]     one product
 *   ['products', 'byIds', [ids]]     products of a cart / setup / checkout (live stock)
 *   ['products', 'all']              every product (dashboard)
 *   ['products', 'facets']           filter options
 *
 * Every key starts with 'products', so invalidateProducts() (called after an order is
 * placed or cancelled — stock changed) refreshes them all at once.
 */
import { apiGet } from './api/fakeServer.js';
import { queryCache } from './cacheService.js';

/** Default values are left out of the URL so equal searches always share one cache key. */
const DEFAULTS = { q: '', category: '', brand: '', minPrice: '', maxPrice: '', minRating: '', status: '', year: '', onSale: '', sort: 'featured', order: '', page: '1' };

export function toQueryString(params) {
  const search = new URLSearchParams();
  Object.keys(params)
    .sort()
    .forEach((key) => {
      const value = params[key] === undefined || params[key] === null ? '' : String(params[key]).trim();
      if (value !== '' && value !== DEFAULTS[key]) search.set(key, value);
    });
  return search.toString();
}

function toCacheMeta(result) {
  return {
    source: result.source,
    keyStr: result.keyStr,
    updatedAt: result.updatedAt,
    expiresAt: result.expiresAt,
    fromOfflineCache: Boolean(result.data?.fromOfflineCache),
  };
}

async function cachedGet(queryKey, path, { signal, forceRefresh = false } = {}) {
  const result = await queryCache.fetchQuery({
    queryKey,
    forceRefresh,
    signal,
    queryFn: async () => (await apiGet(path)).data,
  });
  return { ...result.data, cacheMeta: toCacheMeta(result) };
}

/** Catalog page. `params` are the raw URL search values of the catalog page. */
export function fetchProducts(params, options) {
  const queryString = toQueryString(params);
  return cachedGet(['products', 'list', queryString], `/products?${queryString}`, options);
}

export function fetchProductById(id, options) {
  return cachedGet(['products', 'detail', String(id)], `/products/${encodeURIComponent(id)}`, options);
}

export async function fetchProductsByIds(ids, options) {
  const unique = [...new Set(ids.map(Number))].sort((a, b) => a - b);
  if (unique.length === 0) return { items: [], cacheMeta: null };
  return cachedGet(['products', 'byIds', unique.join(',')], `/products?ids=${unique.join(',')}&limit=200`, options);
}

export function fetchAllProducts(options) {
  return cachedGet(['products', 'all'], '/products?limit=200', options);
}

export function fetchFacets(options) {
  return cachedGet(['products', 'facets'], '/products/facets', options);
}

export function invalidateProducts() {
  return queryCache.invalidateQueries(['products']);
}
