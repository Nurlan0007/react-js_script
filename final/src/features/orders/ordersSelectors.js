import { createSelector } from '@reduxjs/toolkit';
import { ordersSelectors } from './ordersSlice.js';
import { getOrderProgress, ORDER_STATUS_LABELS } from '../../domain/orderStatus.js';
import { PRODUCT_CATEGORIES } from '../../services/api/catalogModel.js';

export const selectAllOrders = ordersSelectors.selectAll;

/**
 * Memoized personal purchase statistics for the dashboard and profile.
 * `now` is passed in so the order stages (placed → delivered) stay current.
 */
export const selectOrderStats = createSelector(
  [selectAllOrders, (_state, now) => Math.floor(now / 60000)], // recalculated at most once a minute
  (orders, minute) => {
    const now = minute * 60000;
    const active = orders.filter((order) => order.status !== 'cancelled');
    const totalSpent = active.reduce((sum, order) => sum + order.pricing.total, 0);
    const unitsBought = active.reduce((sum, order) => sum + order.items.reduce((s, line) => s + line.qty, 0), 0);
    const totalSaved = active.reduce((sum, order) => sum + order.pricing.discount, 0);

    const spendByCategory = PRODUCT_CATEGORIES.map((category) => ({
      category,
      amount: active.reduce(
        (sum, order) =>
          sum + order.items.filter((line) => line.category === category).reduce((s, line) => s + line.price * line.qty, 0),
        0
      ),
    })).filter((row) => row.amount > 0);

    const statusCounts = {};
    orders.forEach((order) => {
      const { status } = getOrderProgress(order, now);
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    const ordersByStatus = Object.entries(ORDER_STATUS_LABELS).map(([status, label]) => ({
      status,
      label,
      count: statusCounts[status] || 0,
    }));

    return {
      orderCount: orders.length,
      activeCount: active.length,
      totalSpent,
      averageOrder: active.length ? totalSpent / active.length : 0,
      unitsBought,
      totalSaved,
      spendByCategory,
      ordersByStatus,
      fromSetups: active.filter((order) => order.source === 'setup').length,
    };
  }
);
