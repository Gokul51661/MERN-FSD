import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Message from '../components/Message';
import { parseApiError, validateLoginForm } from '../utils/validators';

export default function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const submittingRef = useRef(false);

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [banner, setBanner] = useState(() => {
    if (location.state?.message) {
      return {
        text: location.state.message,
        type: location.state.type || 'success',
      };
    }
    if (sessionMessage) {
      return { text: sessionMessage, type: 'error' };
    }
    return null;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setBanner({
        text: location.state.message,
        type: location.state.type || 'success',
      });
      clearSessionMessage();
      navigate(location.pathname, { replace: true, state: null });
    } else if (sessionMessage) {
      setBanner({ text: sessionMessage, type: 'error' });
      clearSessionMessage();
    }
  }, [location.state, location.pathname, sessionMessage, clearSessionMessage, navigate]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (errorMessage) {
      setErrorMessage('');
    }
    if (banner) {
      setBanner(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const errors = validateLoginForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setErrorMessage('');
    setBanner(null);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const apiError = parseApiError(error);
      setErrorMessage(apiError.message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-center">
      <section className="card auth-card" aria-labelledby="login-title">
        <h1 id="login-title" className="card-title">
          Sign In
        </h1>
        <p className="card-subtitle">
          Log in to manage your loan requests.
        </p>

        {banner && <Message type={banner.type} text={banner.text} />}
        <Message type="error" text={errorMessage} />

        <form onSubmit={handleSubmit} noValidate className="form">
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && (
              <span className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter password"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait...' : 'Login'}
          </button>
        </form>

        <p className="card-footer">
          Need an account? <Link to="/register">Register</Link>
        </p>
      </section>
    </main>
  );
}
