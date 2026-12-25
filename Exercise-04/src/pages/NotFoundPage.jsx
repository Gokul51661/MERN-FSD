import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <main className="page-center">
      <section className="auth-card text-center" aria-labelledby="not-found-heading">
        <p className="not-found-code">404</p>
        <h1 id="not-found-heading" className="card-title">
          Page Not Found
        </h1>
        <p className="card-subtitle">
          The page you requested does not exist or has been moved.
        </p>
        <Link to="/" className="btn btn-primary btn-link">
          Go to Home
        </Link>
      </section>
    </main>
  );
}
