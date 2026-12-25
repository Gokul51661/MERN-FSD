import { Link } from 'react-router';

export default function NotAllowedPage() {
  return (
    <main className="page-center">
      <section className="card auth-card text-center" aria-labelledby="not-allowed-title">
        <p className="error-code">403</p>
        <h1 id="not-allowed-title" className="card-title">
          Not Allowed
        </h1>
        <p className="card-subtitle">
          You do not have permission to access this page.
        </p>
        <div className="button-row justify-center">
          <Link to="/dashboard" className="btn btn-primary btn-link">
            Back to Dashboard
          </Link>
          <Link to="/requests" className="btn btn-secondary btn-link">
            View Requests
          </Link>
        </div>
      </section>
    </main>
  );
}
