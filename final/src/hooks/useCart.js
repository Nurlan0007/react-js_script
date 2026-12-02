import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  cartErrorCleared,
  selectCart,
  selectCartQtyById,
  selectCartSummary,
  updateCart,
} from '../features/cart/cartSlice.js';

/** Business-logic hook: everything a component needs to show and change the cart. */
export function useCart() {
  const dispatch = useDispatch();
  const cart = useSelector(selectCart);
  const summary = useSelector(selectCartSummary);
  const qtyById = useSelector(selectCartQtyById);

  const run = useCallback((change) => dispatch(updateCart(change)).unwrap(), [dispatch]);

  return {
    items: cart.items,
    loading: cart.status === 'loading',
    saving: cart.saving > 0,
    error: cart.error?.message ?? null,
    units: summary.units,
    subtotal: summary.subtotal,
    qtyInCart: (productId) => qtyById[productId] ?? 0,
    addToCart: useCallback((product, qty = 1) => run({ type: 'add', product, qty }), [run]),
    addManyToCart: useCallback((lines) => run({ type: 'addMany', lines }), [run]),
    setQty: useCallback((productId, qty) => run({ type: 'setQty', productId, qty }), [run]),
    removeFromCart: useCallback((productId) => run({ type: 'remove', productId }), [run]),
    clearCart: useCallback(() => run({ type: 'clear' }), [run]),
    clearError: useCallback(() => dispatch(cartErrorCleared()), [dispatch]),
  };
}
