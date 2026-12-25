import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../utils/validators";

export default function DashboardPage() {
  const { user, logout, restoreSession } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const heading =
    user?.role === "ADMIN" ? "Admin Dashboard" : "Customer Dashboard";

  async function handleReloadProfile() {
    if (isReloading) {
      return;
    }

    setIsReloading(true);
    setFeedback(null);

    try {
      const data = await restoreSession({ isInitial: false });
      if (data?.user) {
        setFeedback({
          type: "success",
          message: "Profile refreshed from the server.",
        });
      }
    } catch (error) {
      const apiError = extractApiError(error);
      setFeedback({ type: "error", message: apiError.message });
    } finally {
      setIsReloading(false);
    }
  }

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <main className="page-center">
      <section className="dashboard-card" aria-labelledby="dashboard-heading">
        <div className="dashboard-header">
          <div>
            <p className="dashboard-eyebrow">Authenticated Session</p>
            <h1 id="dashboard-heading" className="card-title">
              {heading}
            </h1>
          </div>
          <span
            className={`role-badge ${
              user?.role === "ADMIN" ? "role-admin" : "role-user"
            }`}
          >
            {user?.role}
          </span>
        </div>

        {feedback && (
          <div
            className={`alert ${
              feedback.type === "error" ? "alert-error" : "alert-success"
            }`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </div>
        )}

        <dl className="profile-grid">
          <div className="profile-item">
            <dt>Name</dt>
            <dd>{user?.name}</dd>
          </div>
          <div className="profile-item">
            <dt>Email</dt>
            <dd>{user?.email}</dd>
          </div>
          <div className="profile-item">
            <dt>Age</dt>
            <dd>{user?.age}</dd>
          </div>
          <div className="profile-item">
            <dt>Role</dt>
            <dd>{user?.role}</dd>
          </div>
        </dl>

        <div className="dashboard-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReloadProfile}
            disabled={isReloading || isLoggingOut}
          >
            {isReloading ? "Please wait..." : "Reload Profile"}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleLogout}
            disabled={isLoggingOut || isReloading}
          >
            {isLoggingOut ? "Please wait..." : "Logout"}
          </button>
        </div>
      </section>
    </main>
  );
}
