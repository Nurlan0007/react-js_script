import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { readRequest } from '../app/requestState.js';
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  resetCatalog,
  updateProduct,
} from '../features/products/productsThunks.js';
import {
  selectIsMutating,
  selectMutationError,
  selectProductList,
  selectProductListItems,
} from '../features/products/productsSelectors.js';
import { mutationErrorCleared } from '../features/products/productsSlice.js';
import { useReload } from './useReload.js';

const NO_ITEMS = [];

/**
 * Connects a component to the products slice.
 * The filters come from the URL and are not copied into Redux; `key` only identifies which
 * filters the stored list belongs to, so one page never shows the list of another page.
 */
export function useProducts({
  q = '',
  category = 'all',
  status = 'all',
  minRating = '0',
  sort = 'featured',
  page = 1,
  limit = 6,
  simulateError = false,
}) {
  const dispatch = useDispatch();
  const list = useSelector(selectProductList);
  const items = useSelector(selectProductListItems);
  const mutating = useSelector(selectIsMutating);
  const mutationError = useSelector(selectMutationError);
  const { reloadIndex, reload, takeForceFlag } = useReload();

  const key = JSON.stringify({ q, category, status, minRating, sort, page, limit, simulateError });
  const { isCurrent, loading, refreshing, error, cacheMeta } = readRequest(list, key);

  useEffect(() => {
    const request = dispatch(
      fetchProducts({ key, params: JSON.parse(key), forceRefresh: takeForceFlag() })
    );
    return () => request.abort(); // filters changed or page closed
  }, [dispatch, key, reloadIndex, takeForceFlag]);

  /** Runs a mutation thunk, then refreshes the list. Throws if the mutation failed. */
  const runMutation = async (thunkAction) => {
    const result = await dispatch(thunkAction).unwrap();
    reload();
    return result;
  };

  const clearMutationError = useCallback(() => dispatch(mutationErrorCleared()), [dispatch]);

  return {
    items: isCurrent ? items : NO_ITEMS,
    total: list.total, // the previous number stays visible while new filters load
    page: isCurrent ? list.page : page,
    totalPages: isCurrent ? list.totalPages : 1,
    cacheMeta,
    loading,
    refreshing,
    mutating,
    error: error?.message ?? null,
    mutationError: mutationError?.message ?? null,
    clearMutationError,
    retry: reload,
    createProduct: (payload) => runMutation(createProduct(payload)),
    updateProduct: (id, updates) => runMutation(updateProduct({ id, updates })),
    deleteProduct: (id) => runMutation(deleteProduct(id)),
    resetCatalog: () => runMutation(resetCatalog()),
  };
}

export default useProducts;
