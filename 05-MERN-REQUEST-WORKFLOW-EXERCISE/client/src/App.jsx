import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './context/AuthContext';
import Loading from './components/Loading';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import RoleRoute from './components/RoleRoute';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RequestsPage from './pages/RequestsPage';
import RequestNewPage from './pages/RequestNewPage';
import RequestDetailPage from './pages/RequestDetailPage';
import NotFoundPage from './pages/NotFoundPage';

function HomeRedirect() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <main className="page-center">
        <Loading text="Checking session..." />
      </main>
    );
  }

  return (
    <Navigate
      to={status === 'authenticated' ? '/dashboard' : '/login'}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/requests" element={<RequestsPage />} />
        <Route
          path="/requests/new"
          element={
            <RoleRoute allowedRoles={['USER']}>
              <RequestNewPage />
            </RoleRoute>
          }
        />
        <Route path="/requests/:id" element={<RequestDetailPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
