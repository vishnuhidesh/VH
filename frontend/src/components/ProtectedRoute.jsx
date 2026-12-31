import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="editorial-container py-24 text-center font-mono text-xs text-ink-muted">
        // Verifying session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="editorial-container py-24 text-center">
        <p className="mono-eyebrow text-burgundy">// 403 ACCESS RESTRICTED</p>
        <h1 className="mt-3 font-serif text-3xl font-bold">Administrator access required.</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Your account does not have permission to view this console.
        </p>
      </div>
    );
  }

  return children;
}
