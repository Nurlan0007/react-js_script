import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from './Loader.jsx';

/**
 * Layout route that guards its child routes.
 * Waits for the first auth answer (so a refresh does not bounce a signed-in user),
 * then redirects guests to /login and remembers where they wanted to go.
 * Note: this only protects the UI — the data itself is protected by Firestore rules.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader message="Checking your session…" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}
