import { useCallback, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { placeOrder } from '../features/orders/ordersThunks.js';
import { orderErrorsCleared } from '../features/orders/ordersSlice.js';
import { setupsSelectors } from '../features/setups/setupsSlice.js';
import { calculateTotals } from '../domain/pricing.js';
import { useCart } from './useCart.js';
import { useLiveProducts } from './useLiveProducts.js';

/**
 * Business-logic hook of the checkout page.
 * Source of the order: the cart, or a whole Setup (`setupId`).
 * Shows prices with LIVE data (current price and stock) and calculates totals with the
 * same pricing function the order transaction uses.
 */
export function useCheckout(setupId) {
  const dispatch = useDispatch();
  const cart = useCart();
  const setup = useSelector((state) => (setupId ? setupsSelectors.selectById(state, setupId) : null));
  const { placing, placeError } = useSelector((state) => state.orders);
  const [promoCode, setPromoCode] = useState('');

  const source = setupId ? 'setup' : 'cart';
  const snapshotLines = useMemo(() => (setupId ? setup?.items ?? [] : cart.items), [setupId, setup, cart.items]);
  const productIds = useMemo(() => snapshotLines.map((line) => line.productId), [snapshotLines]);
  const live = useLiveProducts(productIds);

  // Snapshot lines updated with the live price; flagged when stock is not enough.
  const lines = useMemo(
    () =>
      snapshotLines.map((line) => {
        const product = live.byId[line.productId];
        return {
          ...line,
          image: line.image ?? product?.image ?? null,
          price: product?.price ?? line.price,
          stock: product?.stock ?? null,
          priceChanged: Boolean(product && product.price !== line.price),
          outOfStock: Boolean(product && product.stock < line.qty),
        };
      }),
    [snapshotLines, live.byId]
  );

  const totals = useMemo(() => calculateTotals(lines, { promoCode, source }), [lines, promoCode, source]);
  const blocked = lines.length === 0 || lines.some((line) => line.outOfStock);

  const submit = useCallback(
    (shippingAddress) =>
      dispatch(
        placeOrder({
          lines: snapshotLines,
          source,
          setup: setup ? { id: setup.id, name: setup.name } : null,
          promoCode: totals.promoCode ?? '',
          shippingAddress,
        })
      ).unwrap(),
    [dispatch, snapshotLines, source, setup, totals.promoCode]
  );

  return {
    source,
    setup,
    setupMissing: Boolean(setupId) && !setup,
    lines,
    totals,
    promoCode,
    setPromoCode,
    blocked,
    liveLoading: live.loading,
    liveError: live.error,
    placing,
    placeError: placeError ?? null,
    clearError: useCallback(() => dispatch(orderErrorsCleared()), [dispatch]),
    submit,
  };
}
