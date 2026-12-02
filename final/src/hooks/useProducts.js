import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { readRequest } from '../app/requestState.js';
import { fetchProducts } from '../features/products/productsThunks.js';
import { selectProductList, selectProductListItems } from '../features/products/productsSelectors.js';
import { toQueryString } from '../services/productsApi.js';
import { useReload } from './useReload.js';

const NO_ITEMS = [];

/**
 * Catalog data for the current URL parameters.
 * `key` is the canonical query string: equal searches produce the same key, so changing a
 * value back and forth or re-rendering never sends a duplicate request (and a repeated
 * search is answered from the query cache).
 */
export function useProducts(params) {
  const dispatch = useDispatch();
  const list = useSelector(selectProductList);
  const items = useSelector(selectProductListItems);
  const { reloadIndex, reload, takeForceFlag } = useReload();

  const key = toQueryString(params);
  const { isCurrent, loading, refreshing, error, cacheMeta } = readRequest(list, key);

  useEffect(() => {
    const request = dispatch(
      fetchProducts({ key, params: Object.fromEntries(new URLSearchParams(key)), forceRefresh: takeForceFlag() })
    );
    return () => request.abort(); // filters changed or page closed → old request cancelled
  }, [dispatch, key, reloadIndex, takeForceFlag]);

  return {
    items: isCurrent ? items : NO_ITEMS,
    total: list.total,
    page: isCurrent ? list.page : Number(params.page) || 1,
    totalPages: isCurrent ? list.totalPages : 1,
    cacheMeta,
    loading,
    refreshing,
    error: error?.message ?? null,
    retry: reload,
  };
}

export default useProducts;
