import { useCallback, useRef, useState } from 'react';
import { useOnReconnect } from './useOnlineStatus.js';

/**
 * Shared by the data hooks. `reload(force)` repeats the request; with `force` the cached
 * answer is skipped. It also reloads by itself when the connection comes back.
 */
export function useReload() {
  const [reloadIndex, setReloadIndex] = useState(0);
  const forceRef = useRef(false);

  const reload = useCallback((force = false) => {
    forceRef.current = Boolean(force);
    setReloadIndex((index) => index + 1);
  }, []);

  useOnReconnect(() => reload(true));

  /** Returns the force flag once and resets it. */
  const takeForceFlag = useCallback(() => {
    const force = forceRef.current;
    forceRef.current = false;
    return force;
  }, []);

  return { reloadIndex, reload, takeForceFlag };
}
