import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

export default function PublicOnlyRoute({ children }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <main className="page-center">
        <div className="status-card" role="status" aria-live="polite">
          Checking session...
        </div>
      </main>
    );
  }

  if (status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return children ?? <Outlet />;
}
