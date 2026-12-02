import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { cancelOrder, fetchOrders } from '../features/orders/ordersThunks.js';
import { orderErrorsCleared, ordersSelectors } from '../features/orders/ordersSlice.js';
import { selectOrderStats } from '../features/orders/ordersSelectors.js';
import { useNow } from './useNow.js';

/** Business-logic hook: purchase history, live stages and cancellation. */
export function useOrders() {
  const dispatch = useDispatch();
  const now = useNow();
  const orders = useSelector(ordersSelectors.selectAll);
  const { status, error, cancellingId, cancelError } = useSelector((state) => state.orders);
  const stats = useSelector((state) => selectOrderStats(state, now));

  return {
    orders,
    stats,
    now,
    loading: status === 'loading',
    error: error?.message ?? null,
    cancellingId,
    cancelError: cancelError?.message ?? null,
    reload: useCallback(() => dispatch(fetchOrders()), [dispatch]),
    cancelOrder: useCallback((orderId) => dispatch(cancelOrder(orderId)).unwrap(), [dispatch]),
    clearErrors: useCallback(() => dispatch(orderErrorsCleared()), [dispatch]),
  };
}

export function useOrder(orderId) {
  const order = useSelector((state) => ordersSelectors.selectById(state, orderId)) ?? null;
  const status = useSelector((state) => state.orders.status);
  return {
    order,
    loading: status === 'loading' || status === 'idle',
    notFound: !order && (status === 'succeeded' || status === 'failed'),
  };
}
