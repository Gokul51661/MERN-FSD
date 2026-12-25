import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Message from '../components/Message';
import { parseApiError } from '../utils/validators';

export default function DashboardPage() {
  const { user, logout, restoreSession } = useAuth();
  const navigate = useNavigate();
  const reloadRef = useRef(false);
  const logoutRef = useRef(false);

  const [isReloading, setIsReloading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const heading =
    user?.role === 'ADMIN' ? 'Admin Dashboard' : 'Customer Dashboard';

  async function handleReloadProfile() {
    if (reloadRef.current) {
      return;
    }

    reloadRef.current = true;
    setIsReloading(true);
    setFeedback(null);

    try {
      const refreshed = await restoreSession({ isInitial: false });
      if (refreshed) {
        setFeedback({ type: 'success', text: 'Profile refreshed successfully.' });
      }
    } catch (error) {
      const apiError = parseApiError(error);
      setFeedback({ type: 'error', text: apiError.message });
    } finally {
      reloadRef.current = false;
      setIsReloading(false);
    }
  }

  async function handleLogout() {
    if (logoutRef.current) {
      return;
    }

    logoutRef.current = true;
    setIsLoggingOut(true);

    try {
      await logout();
    } finally {
      logoutRef.current = false;
      navigate('/login', { replace: true });
    }
  }

  return (
    <main className="page-container">
      <section className="card" aria-labelledby="dashboard-title">
        <div className="section-header">
          <div>
            <p className="eyebrow">Loan Request Workflow</p>
            <h1 id="dashboard-title" className="card-title">
              {heading}
            </h1>
          </div>
          <span
            className={`role-pill ${
              user?.role === 'ADMIN' ? 'role-admin' : 'role-user'
            }`}
          >
            {user?.role}
          </span>
        </div>

        {feedback && <Message type={feedback.type} text={feedback.text} />}

        <dl className="info-grid">
          <div className="info-item">
            <dt>Name</dt>
            <dd>{user?.name}</dd>
          </div>
          <div className="info-item">
            <dt>Email</dt>
            <dd>{user?.email}</dd>
          </div>
          <div className="info-item">
            <dt>Age</dt>
            <dd>{user?.age}</dd>
          </div>
          <div className="info-item">
            <dt>Role</dt>
            <dd>{user?.role}</dd>
          </div>
        </dl>

        <div className="button-row">
          <Link to="/requests" className="btn btn-primary btn-link">
            View Requests
          </Link>
          {user?.role === 'USER' && (
            <Link to="/requests/new" className="btn btn-secondary btn-link">
              New Request
            </Link>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReloadProfile}
            disabled={isReloading || isLoggingOut}
          >
            {isReloading ? 'Please wait...' : 'Reload Profile'}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleLogout}
            disabled={isLoggingOut || isReloading}
          >
            {isLoggingOut ? 'Please wait...' : 'Logout'}
          </button>
        </div>
      </section>
    </main>
  );
}
