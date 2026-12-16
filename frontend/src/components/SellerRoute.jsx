import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function SellerRoute({ children }) {
  const { isAuthenticated, isSeller, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Verifying seller access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location, preferredRole: 'seller' }} replace />;
  }

  if (!isSeller) {
    return <Navigate to="/" replace />;
  }

  return children;
}
