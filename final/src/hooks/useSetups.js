import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addProductToSetup,
  createSetup,
  deleteSetup,
  fetchSetups,
  setupMutationReset,
  setupsSelectors,
  updateSetup,
} from '../features/setups/setupsSlice.js';
import { analyzeSetup } from '../domain/setupRules.js';
import { setLineQty, removeLine } from '../domain/cart.js';
import { useLiveProducts } from './useLiveProducts.js';

/** Business-logic hook: list and CRUD of the user's Setups. */
export function useSetups() {
  const dispatch = useDispatch();
  const setups = useSelector(setupsSelectors.selectAll);
  const { status, error, mutation } = useSelector((state) => state.setups);

  return {
    setups,
    loading: status === 'loading',
    error: error?.message ?? null,
    saving: mutation.status === 'pending',
    mutationError: mutation.status === 'failed' ? mutation.error : null,
    reload: useCallback(() => dispatch(fetchSetups()), [dispatch]),
    createSetup: useCallback((values) => dispatch(createSetup(values)).unwrap(), [dispatch]),
    updateSetup: useCallback((id, changes) => dispatch(updateSetup({ id, changes })).unwrap(), [dispatch]),
    deleteSetup: useCallback((id) => dispatch(deleteSetup(id)).unwrap(), [dispatch]),
    addProductToSetup: useCallback((id, product, qty = 1) => dispatch(addProductToSetup({ id, product, qty })).unwrap(), [dispatch]),
    resetMutation: useCallback(() => dispatch(setupMutationReset()), [dispatch]),
  };
}

/**
 * One Setup with its live product data and the rule-engine analysis
 * (budget, missing parts, compatibility, stock). Analysis is memoized.
 */
export function useSetup(setupId) {
  const dispatch = useDispatch();
  const setup = useSelector((state) => setupsSelectors.selectById(state, setupId)) ?? null;
  const listStatus = useSelector((state) => state.setups.status);
  const productIds = useMemo(() => (setup?.items ?? []).map((line) => line.productId), [setup]);
  const live = useLiveProducts(productIds);

  const analysis = useMemo(() => (setup ? analyzeSetup(setup, live.byId) : null), [setup, live.byId]);

  const saveItems = useCallback(
    (items) => dispatch(updateSetup({ id: setupId, changes: { items } })).unwrap(),
    [dispatch, setupId]
  );

  return {
    setup,
    loading: listStatus === 'loading' || listStatus === 'idle',
    notFound: !setup && (listStatus === 'succeeded' || listStatus === 'failed'),
    liveProducts: live.byId,
    liveLoading: live.loading,
    analysis,
    setItemQty: (productId, qty) => saveItems(setLineQty(setup.items, productId, qty)),
    removeItem: (productId) => saveItems(removeLine(setup.items, productId)),
  };
}
