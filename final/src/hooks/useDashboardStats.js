import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { readRequest } from '../app/requestState.js';
import { DASHBOARD_KEY } from '../features/dashboard/dashboardSlice.js';
import { fetchDashboard } from '../features/products/productsThunks.js';
import {
  selectCategoryBreakdown,
  selectDashboard,
  selectDashboardCount,
  selectDashboardStats,
  selectPriceTierBreakdown,
  selectStatusBreakdown,
  selectTopRankedItems,
} from '../features/dashboard/dashboardSelectors.js';
import { useReload } from './useReload.js';

/** Connects the dashboard to its slice. All numbers come from memoized selectors. */
export function useDashboardStats({
  selectedCategory = 'all',
  selectedStatus = 'all',
  maxPrice = 4000,
}) {
  const dispatch = useDispatch();
  const filters = { selectedCategory, selectedStatus, maxPrice };
  const dashboard = useSelector(selectDashboard);
  const { reloadIndex, reload, takeForceFlag } = useReload();
  const { loading, error, cacheMeta } = readRequest(dashboard, DASHBOARD_KEY);

  useEffect(() => {
    const request = dispatch(fetchDashboard({ forceRefresh: takeForceFlag() }));
    return () => request.abort();
  }, [dispatch, reloadIndex, takeForceFlag]);

  return {
    allItemsCount: useSelector(selectDashboardCount),
    stats: useSelector((state) => selectDashboardStats(state, filters)),
    categoryBreakdown: useSelector((state) => selectCategoryBreakdown(state, filters)),
    statusBreakdown: useSelector((state) => selectStatusBreakdown(state, filters)),
    priceTierBreakdown: useSelector((state) => selectPriceTierBreakdown(state, filters)),
    topRankedItems: useSelector((state) => selectTopRankedItems(state, filters)),
    cacheMeta,
    loading,
    error: error?.message ?? null,
    refreshDashboard: reload,
  };
}

export default useDashboardStats;
