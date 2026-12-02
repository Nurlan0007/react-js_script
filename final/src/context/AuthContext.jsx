/**
 * AuthContext — reactive authentication state for the whole app.
 * `loading` is true until the first onAuthStateChanged answer, so protected routes
 * never redirect a signed-in user to /login during a page refresh.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  formatAuthError,
  getBackendInfo,
  loginWithEmailPassword,
  logoutCurrentUser,
  registerWithEmailPassword,
  signInWithGoogle,
  subscribeToAuthChanges,
  supportsGoogleSignIn,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(
    () =>
      subscribeToAuthChanges((nextUser) => {
        setUser(nextUser);
        setLoading(false);
      }),
    []
  );

  /** Runs an auth action with shared loading / error handling. */
  const runAction = useCallback(async (action) => {
    setActionLoading(true);
    setAuthError(null);
    try {
      const result = await action();
      if (result !== undefined) setUser(result);
      return result;
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      throw Object.assign(new Error(message), { code: err?.code });
    } finally {
      setActionLoading(false);
    }
  }, []);

  const signup = useCallback(
    (email, password, displayName) =>
      runAction(() => registerWithEmailPassword(email, password, displayName)),
    [runAction]
  );
  const login = useCallback(
    (email, password) => runAction(() => loginWithEmailPassword(email, password)),
    [runAction]
  );
  const loginWithGoogle = useCallback(() => runAction(() => signInWithGoogle()), [runAction]);
  const logout = useCallback(
    () => runAction(async () => {
      await logoutCurrentUser();
      return null;
    }),
    [runAction]
  );
  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      actionLoading,
      authError,
      clearAuthError,
      signup,
      login,
      loginWithGoogle,
      logout,
      supportsGoogleSignIn,
      backend: getBackendInfo(),
    }),
    [user, loading, actionLoading, authError, clearAuthError, signup, login, loginWithGoogle, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
