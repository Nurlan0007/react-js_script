import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from './useDebounce.js';
import { DEFAULT_PAGE_SIZE, SORT_FIELDS } from '../services/api/catalogModel.js';

export const FILTER_KEYS = ['q', 'category', 'brand', 'minPrice', 'maxPrice', 'minRating', 'status', 'year', 'onSale'];

/**
 * The URL is the single source of truth for catalog search, filters, sorting and paging
 * (useSearchParams). So a refresh, a shared link or Back/Forward restore the same results.
 *
 * Only the search box has local state: it is debounced (350 ms) before it is written to
 * the URL, and nothing is written when the debounced text equals the URL value — no
 * duplicate requests for unchanged searches.
 */
export function useCatalogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo(() => {
    const read = (key, fallback = '') => searchParams.get(key) ?? fallback;
    return {
      ...Object.fromEntries(FILTER_KEYS.map((key) => [key, read(key)])),
      sort: SORT_FIELDS[read('sort')] ? read('sort') : 'featured',
      order: read('order'),
      page: Math.max(1, parseInt(read('page', '1'), 10) || 1),
      limit: parseInt(read('limit', String(DEFAULT_PAGE_SIZE)), 10) || DEFAULT_PAGE_SIZE,
    };
  }, [searchParams]);

  /** Writes changes to the URL. Any filter change goes back to page 1. */
  const setParams = useCallback(
    (updates, { resetPage = true, replace = false } = {}) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(updates).forEach(([key, value]) => {
            const text = value === undefined || value === null ? '' : String(value).trim();
            const isDefault =
              text === '' ||
              (key === 'sort' && text === 'featured') ||
              (key === 'page' && text === '1') ||
              (key === 'limit' && text === String(DEFAULT_PAGE_SIZE));
            if (isDefault) next.delete(key);
            else next.set(key, text);
          });
          if (resetPage && !('page' in updates)) next.delete('page');
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  const resetFilters = useCallback(() => setSearchParams({}), [setSearchParams]);

  // Search box: local text → debounced → URL
  const [searchText, setSearchText] = useState(params.q);
  const debouncedSearch = useDebounce(searchText, 350);

  useEffect(() => {
    setSearchText(params.q); // Back / Forward / reset changed the URL
  }, [params.q]);

  useEffect(() => {
    if (debouncedSearch.trim() !== params.q) setParams({ q: debouncedSearch }, { replace: true });
    // params.q is intentionally not a dependency: only a new debounced value should write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, setParams]);

  const activeFilterCount = FILTER_KEYS.filter((key) => params[key] !== '').length;

  return { params, setParams, resetFilters, searchText, setSearchText, activeFilterCount };
}
