import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '../context/AuthContext.jsx';
import { loadUserData } from '../features/session/sessionSlice.js';
import { useOnReconnect } from './useOnlineStatus.js';

/**
 * Keeps Redux user data in sync with the signed-in user:
 * sign-in → merge guest data + load the account's data; sign-out → load the guest data.
 * Mounted once, in the root layout.
 */
export function useUserDataSync() {
  const dispatch = useDispatch();
  const { user, loading } = useAuth();
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!loading) dispatch(loadUserData(uid));
  }, [dispatch, uid, loading]);

  // Back online: reload, so changes made on another device show up.
  useOnReconnect(() => {
    if (!loading) dispatch(loadUserData(uid));
  });
}
