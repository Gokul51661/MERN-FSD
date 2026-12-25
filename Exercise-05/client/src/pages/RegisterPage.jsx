import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Message from '../components/Message';
import { parseApiError, validateRegisterForm } from '../utils/validators';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  age: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (errorMessage) {
      setErrorMessage('');
      setErrorDetails([]);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const errors = validateRegisterForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setErrorMessage('');
    setErrorDetails([]);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        age: Number(form.age),
      });

      navigate('/login', {
        replace: true,
        state: {
          message: 'Registration successful. Please log in.',
          type: 'success',
        },
      });
    } catch (error) {
      const apiError = parseApiError(error);
      setErrorMessage(apiError.message);

      if (apiError.status === 400 && apiError.errors.length > 0) {
        const nextFieldErrors = {};
        const extraMessages = [];
        for (const item of apiError.errors) {
          if (item?.field && item?.message) {
            nextFieldErrors[item.field] = item.message;
          } else if (item?.message) {
            extraMessages.push(item.message);
          }
        }
        if (Object.keys(nextFieldErrors).length > 0) {
          setFieldErrors(nextFieldErrors);
        }
        setErrorDetails(extraMessages);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-center">
      <section className="card auth-card" aria-labelledby="register-title">
        <h1 id="register-title" className="card-title">
          Create Account
        </h1>
        <p className="card-subtitle">
          Register to submit and track loan requests.
        </p>

        <Message type="error" text={errorMessage} details={errorDetails} />

        <form onSubmit={handleSubmit} noValidate className="form">
          <div className="form-group">
            <label htmlFor="reg-name">Name</label>
            <input
              id="reg-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Full name"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && (
              <span className="field-error" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Min 8 chars, upper, lower & special"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-age">Age</label>
            <input
              id="reg-age"
              name="age"
              type="number"
              min="18"
              step="1"
              value={form.age}
              onChange={handleChange}
              placeholder="18 or older"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.age)}
            />
            {fieldErrors.age && (
              <span className="field-error" role="alert">
                {fieldErrors.age}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait...' : 'Register'}
          </button>
        </form>

        <p className="card-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
