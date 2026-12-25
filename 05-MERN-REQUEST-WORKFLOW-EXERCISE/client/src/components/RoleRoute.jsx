import { Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import NotAllowedPage from '../pages/NotAllowedPage';

export default function RoleRoute({ allowedRoles = [], children }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return <NotAllowedPage />;
  }

  return children ?? <Outlet />;
}
