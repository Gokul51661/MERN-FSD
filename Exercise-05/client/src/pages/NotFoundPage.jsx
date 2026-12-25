import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <main className="page-center">
      <section className="card auth-card text-center" aria-labelledby="not-found-title">
        <p className="error-code">404</p>
        <h1 id="not-found-title" className="card-title">
          Page Not Found
        </h1>
        <p className="card-subtitle">
          The page you are looking for does not exist.
        </p>
        <Link to="/" className="btn btn-primary btn-link">
          Go Home
        </Link>
      </section>
    </main>
  );
}
