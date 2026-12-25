import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function PublicOnlyRoute({ children }) {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <main className="page-center">
        <Loading text="Checking session..." />
      </main>
    );
  }

  if (status === 'authenticated') {
    return <Navigate to="/dashboard" replace />;
  }

  return children ?? <Outlet />;
}
