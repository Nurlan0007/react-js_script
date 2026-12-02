import { createSelector } from '@reduxjs/toolkit';
import { AVAILABILITY_STATUSES, LOW_STOCK_THRESHOLD, PRODUCT_CATEGORIES } from '../../services/api/catalogModel.js';
import { pickProducts, selectProductEntities } from '../products/productsSelectors.js';

const PRICE_TIERS = [
  { label: 'Essential (< $500)', min: 0, max: 500 },
  { label: 'Performance ($500 – $1,299)', min: 500, max: 1300 },
  { label: 'Flagship ($1,300+)', min: 1300, max: Infinity },
];

const sumBy = (items, getValue) => items.reduce((sum, item) => sum + getValue(item), 0);
const percentOf = (count, total) => (total > 0 ? Math.round((count / total) * 100) : 0);

export const selectDashboard = (state) => state.dashboard;
export const selectDashboardCount = (state) => state.dashboard.ids.length;

/** Memoized: all products of the dashboard. */
const selectDashboardItems = createSelector(
  [selectProductEntities, (state) => state.dashboard.ids],
  pickProducts
);

/**
 * Memoized: products matching the dashboard filters.
 * The filters live in the Dashboard component and are passed as an argument;
 * each one is read separately, so only a real change causes a recalculation.
 */
export const selectFilteredDashboardItems = createSelector(
  [
    selectDashboardItems,
    (_state, filters) => filters.selectedCategory,
    (_state, filters) => filters.selectedStatus,
    (_state, filters) => filters.maxPrice,
  ],
  (items, category, status, maxPrice) =>
    items.filter(
      (item) =>
        (category === 'all' || item.category === category) &&
        (status === 'all' || item.availabilityStatus === status) &&
        item.price <= Number(maxPrice)
    )
);

/** Memoized: KPI values. */
export const selectDashboardStats = createSelector([selectFilteredDashboardItems], (items) => {
  const count = items.length;
  const average = (getValue) => (count > 0 ? sumBy(items, getValue) / count : 0);

  return {
    totalItems: count,
    totalUnits: sumBy(items, (item) => item.stock),
    totalInventoryValue: sumBy(items, (item) => item.price * item.stock),
    averagePrice: Math.round(average((item) => item.price)),
    averageRating: average((item) => item.rating).toFixed(2),
    lowStockCount: items.filter((item) => item.stock > 0 && item.stock < LOW_STOCK_THRESHOLD).length,
    outOfStockCount: items.filter((item) => item.stock === 0).length,
    onSaleCount: items.filter((item) => item.discountPercentage > 0).length,
  };
});

/** Memoized: numbers for each category. */
export const selectCategoryBreakdown = createSelector([selectFilteredDashboardItems], (items) =>
  PRODUCT_CATEGORIES.map((category) => {
    const matching = items.filter((item) => item.category === category);
    const count = matching.length;
    return {
      category,
      count,
      share: percentOf(count, items.length),
      avgPrice: count > 0 ? Math.round(sumBy(matching, (item) => item.price) / count) : 0,
      avgRating: (count > 0 ? sumBy(matching, (item) => item.rating) / count : 0).toFixed(2),
    };
  })
);

/** Memoized: numbers for each availability status. */
export const selectStatusBreakdown = createSelector([selectFilteredDashboardItems], (items) =>
  AVAILABILITY_STATUSES.map((status) => {
    const matching = items.filter((item) => item.availabilityStatus === status);
    return { status, count: matching.length, totalUnits: sumBy(matching, (item) => item.stock) };
  })
);

/** Memoized: numbers for each price tier. */
export const selectPriceTierBreakdown = createSelector([selectFilteredDashboardItems], (items) =>
  PRICE_TIERS.map(({ label, min, max }) => {
    const count = items.filter((item) => item.price >= min && item.price < max).length;
    return { label, min, max, count, share: percentOf(count, items.length) };
  })
);

/** Memoized: 6 best rated products. */
export const selectTopRankedItems = createSelector([selectFilteredDashboardItems], (items) =>
  [...items].sort((a, b) => b.rating - a.rating).slice(0, 6)
);
