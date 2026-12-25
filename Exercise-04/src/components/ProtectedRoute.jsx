import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { status, sessionMessage } = useAuth();

  if (status === "loading") {
    return (
      <main className="page-center">
        <div className="status-card" role="status" aria-live="polite">
          Checking session...
        </div>
      </main>
    );
  }

  if (status !== "authenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={
          sessionMessage
            ? { message: sessionMessage, type: "error" }
            : undefined
        }
      />
    );
  }

  return children ?? <Outlet />;
}
