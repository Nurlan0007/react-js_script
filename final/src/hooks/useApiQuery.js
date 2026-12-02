import { useCallback, useEffect, useRef, useState } from 'react';
import { useOnReconnect } from './useOnlineStatus.js';

/**
 * Generic data-fetching hook with { data, loading, error } states.
 *
 * - `queryFn({ signal, forceRefresh })` must return a Promise (a service function)
 * - `key` decides when to fetch again: the same key never triggers a second request
 * - the previous request is aborted when the key changes, and a late answer of an old
 *   request is ignored (requestRef check), so stale data can never overwrite new data
 * - refetch(true) skips the query cache; the connection coming back refetches as well
 * - `enabled: false` skips fetching (e.g. nothing to load yet)
 */
export function useApiQuery(queryFn, key, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const [reloadIndex, setReloadIndex] = useState(0);
  const forceRef = useRef(false);
  const requestRef = useRef(0);
  const queryFnRef = useRef(queryFn);
  queryFnRef.current = queryFn;

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    const requestId = ++requestRef.current;
    const controller = new AbortController();
    const forceRefresh = forceRef.current;
    forceRef.current = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    queryFnRef
      .current({ signal: controller.signal, forceRefresh })
      .then((data) => {
        if (requestId === requestRef.current) setState({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (err.name === 'AbortError' || requestId !== requestRef.current) return;
        setState((prev) => ({ ...prev, loading: false, error: { message: err.message, code: err.code } }));
      });

    return () => controller.abort();
  }, [key, enabled, reloadIndex]);

  const refetch = useCallback((force = false) => {
    forceRef.current = force;
    setReloadIndex((index) => index + 1);
  }, []);

  useOnReconnect(() => refetch(true));

  return { ...state, refetch };
}
