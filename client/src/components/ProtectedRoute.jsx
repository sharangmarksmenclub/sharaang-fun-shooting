import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <section className="container section"><div className="empty-card">Loading…</div></section>;
  }
  if (!user || user.role !== role) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/trainer/login'} replace />;
  }
  return children;
}
