import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import {
  REGISTER_SUCCESS_MESSAGE,
  extractApiError,
  validateRegisterForm,
} from "../utils/validators";

const INITIAL_FORM = {
  name: "",
  email: "",
  password: "",
  age: "",
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverErrorDetails, setServerErrorDetails] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
      setServerErrorDetails([]);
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
      setServerError("");
      setServerErrorDetails([]);
      return;
    }

    setFieldErrors({});
    setServerError("");
    setServerErrorDetails([]);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        age: Number(form.age),
      });

      navigate("/login", {
        replace: true,
        state: {
          message: REGISTER_SUCCESS_MESSAGE,
          type: "success",
        },
      });
    } catch (error) {
      const apiError = extractApiError(error);
      setServerError(apiError.message);

      if (apiError.status === 400 && apiError.errors.length > 0) {
        const nextFieldErrors = {};
        const generalDetails = [];

        for (const item of apiError.errors) {
          if (item && item.field && item.message) {
            nextFieldErrors[item.field] = item.message;
          } else if (item && item.message) {
            generalDetails.push(item.message);
          }
        }

        if (Object.keys(nextFieldErrors).length > 0) {
          setFieldErrors(nextFieldErrors);
        }
        setServerErrorDetails(generalDetails);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-center">
      <section className="auth-card" aria-labelledby="register-heading">
        <h1 id="register-heading" className="card-title">
          Create Account
        </h1>
        <p className="card-subtitle">
          Register as a customer. Your role is assigned automatically by the server.
        </p>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <p>{serverError}</p>
            {serverErrorDetails.length > 0 && (
              <ul className="alert-list">
                {serverErrorDetails.map((msg, index) => (
                  <li key={`${msg}-${index}`}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="form-group">
            <label htmlFor="register-name">Name</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
              disabled={isSubmitting}
            />
            {fieldErrors.name && (
              <span id="register-name-error" className="field-error" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
              disabled={isSubmitting}
            />
            {fieldErrors.email && (
              <span id="register-email-error" className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Min 8 chars, upper, lower & special"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "register-password-error" : "register-password-hint"
              }
              disabled={isSubmitting}
            />
            <span id="register-password-hint" className="field-hint">
              Must be at least 8 characters with uppercase, lowercase, and a special character.
            </span>
            {fieldErrors.password && (
              <span id="register-password-error" className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-age">Age</label>
            <input
              id="register-age"
              name="age"
              type="number"
              inputMode="numeric"
              min="18"
              step="1"
              value={form.age}
              onChange={handleChange}
              placeholder="18 or older"
              aria-invalid={Boolean(fieldErrors.age)}
              aria-describedby={fieldErrors.age ? "register-age-error" : undefined}
              disabled={isSubmitting}
            />
            {fieldErrors.age && (
              <span id="register-age-error" className="field-error" role="alert">
                {fieldErrors.age}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : "Register"}
          </button>
        </form>

        <p className="card-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
