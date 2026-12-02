import { useMemo } from 'react';
import { fetchFacets, fetchProductsByIds } from '../services/productsApi.js';
import { useApiQuery } from './useApiQuery.js';

/**
 * Live price + stock for a list of product ids (cart, setup, checkout).
 * Returns `byId` — a map productId → product — plus the request states.
 */
export function useLiveProducts(productIds) {
  const ids = useMemo(() => [...new Set(productIds)].sort((a, b) => a - b), [productIds]);
  const key = ids.join(',');
  const query = useApiQuery((options) => fetchProductsByIds(ids, options), key, { enabled: ids.length > 0 });

  const byId = useMemo(
    () => Object.fromEntries((query.data?.items ?? []).map((product) => [product.id, product])),
    [query.data]
  );

  return { byId, loading: query.loading, error: query.error?.message ?? null, refetch: query.refetch };
}

/** Values for the catalog filter controls (brands, years, price range). */
export function useFacets() {
  const query = useApiQuery((options) => fetchFacets(options), 'facets');
  return { facets: query.data, loading: query.loading, error: query.error?.message ?? null };
}
