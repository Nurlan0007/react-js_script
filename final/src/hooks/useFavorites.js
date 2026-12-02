import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addFavorite,
  favoritesSelectors,
  removeFavorite,
  updateFavorite,
} from '../features/favorites/favoritesSlice.js';

/** Business-logic hook for the wishlist (works for guests and signed-in users). */
export function useFavorites() {
  const dispatch = useDispatch();
  const favorites = useSelector(favoritesSelectors.selectAll);
  const entities = useSelector(favoritesSelectors.selectEntities);
  const { status, pendingIds, error } = useSelector((state) => state.favorites);

  const isFavorite = useCallback((productId) => Boolean(entities[productId]), [entities]);

  const toggleFavorite = useCallback(
    (product) =>
      dispatch(entities[product.id] ? removeFavorite(product.id) : addFavorite(product)).unwrap(),
    [dispatch, entities]
  );

  return {
    favorites,
    loading: status === 'loading',
    error: error?.message ?? null,
    isFavorite,
    isPending: (productId) => pendingIds.includes(productId),
    toggleFavorite,
    updateFavorite: useCallback((productId, changes) => dispatch(updateFavorite({ productId, ...changes })).unwrap(), [dispatch]),
    removeFavorite: useCallback((productId) => dispatch(removeFavorite(productId)).unwrap(), [dispatch]),
  };
}
