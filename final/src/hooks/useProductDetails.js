import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { readRequest } from '../app/requestState.js';
import { fetchProductById } from '../features/products/productsThunks.js';
import {
  selectCurrentProduct,
  selectProductDetails,
  selectRelatedProducts,
} from '../features/productDetails/productDetailsSelectors.js';
import { useReload } from './useReload.js';

const NO_ITEMS = [];

/** One product by id (separate request from the list), with 400 / 404 detection. */
export function useProductDetails(id) {
  const dispatch = useDispatch();
  const details = useSelector(selectProductDetails);
  const currentItem = useSelector(selectCurrentProduct);
  const relatedItems = useSelector(selectRelatedProducts);
  const { reloadIndex, reload, takeForceFlag } = useReload();

  const { isCurrent, loading, error, cacheMeta } = readRequest(details, String(id));

  useEffect(() => {
    const request = dispatch(fetchProductById({ id, forceRefresh: takeForceFlag() }));
    return () => request.abort(); // another product opened → the old request is cancelled
  }, [dispatch, id, reloadIndex, takeForceFlag]);

  return {
    item: isCurrent ? currentItem : null,
    relatedItems: isCurrent ? relatedItems : NO_ITEMS,
    cacheMeta,
    loading,
    error: error?.message ?? null,
    isInvalidId: error?.code === 'INVALID_ID',
    isNotFound: error?.code === 'NOT_FOUND',
    retry: reload,
  };
}

export default useProductDetails;
