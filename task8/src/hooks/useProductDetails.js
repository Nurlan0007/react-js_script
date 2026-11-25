import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { readRequest } from '../app/requestState.js';
import {
  deleteProduct,
  fetchProductById,
  updateProduct,
} from '../features/products/productsThunks.js';
import { selectIsMutating, selectMutationError } from '../features/products/productsSelectors.js';
import { mutationErrorCleared } from '../features/products/productsSlice.js';
import {
  selectCurrentProduct,
  selectProductDetails,
  selectRelatedProducts,
} from '../features/productDetails/productDetailsSelectors.js';
import { useReload } from './useReload.js';

const NO_ITEMS = [];

/** Connects the details page to the productDetails slice. */
export function useProductDetails(id) {
  const dispatch = useDispatch();
  const details = useSelector(selectProductDetails);
  const currentItem = useSelector(selectCurrentProduct);
  const relatedItems = useSelector(selectRelatedProducts);
  const mutating = useSelector(selectIsMutating);
  const mutationError = useSelector(selectMutationError);
  const { reloadIndex, reload, takeForceFlag } = useReload();

  const { isCurrent, loading, error, cacheMeta } = readRequest(details, String(id));
  const item = isCurrent ? currentItem : null;

  useEffect(() => {
    const request = dispatch(fetchProductById({ id, forceRefresh: takeForceFlag() }));
    return () => request.abort(); // another product was opened or the page was closed
  }, [dispatch, id, reloadIndex, takeForceFlag]);

  const updateCurrentItem = async (updates) => {
    if (!item) return null;
    const updated = await dispatch(updateProduct({ id: item.id, updates })).unwrap();
    reload();
    return updated;
  };

  const deleteCurrentItem = async () => {
    if (!item) return null;
    return dispatch(deleteProduct(item.id)).unwrap();
  };

  const clearMutationError = useCallback(() => dispatch(mutationErrorCleared()), [dispatch]);

  return {
    item,
    relatedItems: isCurrent ? relatedItems : NO_ITEMS,
    cacheMeta,
    loading,
    mutating,
    error: error?.message ?? null,
    isInvalidId: error?.code === 'INVALID_ID',
    isNotFound: error?.code === 'NOT_FOUND',
    mutationError: mutationError?.message ?? null,
    clearMutationError,
    retry: reload,
    updateCurrentItem,
    deleteCurrentItem,
  };
}

export default useProductDetails;
