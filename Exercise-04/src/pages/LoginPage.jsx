import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { extractApiError, validateLoginForm } from "../utils/validators";

const INITIAL_FORM = {
  email: "",
  password: "",
};

export default function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const submittingRef = useRef(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [banner, setBanner] = useState(() => {
    if (location.state?.message) {
      return {
        message: location.state.message,
        type: location.state.type || "success",
      };
    }
    if (sessionMessage) {
      return { message: sessionMessage, type: "error" };
    }
    return null;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setBanner({
        message: location.state.message,
        type: location.state.type || "success",
      });
      clearSessionMessage();
      navigate(location.pathname, { replace: true, state: null });
    } else if (sessionMessage) {
      setBanner({ message: sessionMessage, type: "error" });
      clearSessionMessage();
    }
  }, [location.state, location.pathname, sessionMessage, clearSessionMessage, navigate]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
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
      setServerError("");
      return;
    }

    setFieldErrors({});
    setServerError("");
    setBanner(null);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });

      navigate("/dashboard", { replace: true });
    } catch (error) {
      const apiError = extractApiError(error);
      setServerError(apiError.message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-center">
      <section className="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading" className="card-title">
          Sign In
        </h1>
        <p className="card-subtitle">
          Log in to access your authenticated dashboard.
        </p>

        {banner && (
          <div
            className={`alert ${banner.type === "error" ? "alert-error" : "alert-success"}`}
            role={banner.type === "error" ? "alert" : "status"}
          >
            {banner.message}
          </div>
        )}

        {serverError && (
          <div className="alert alert-error" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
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
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              disabled={isSubmitting}
            />
            {fieldErrors.email && (
              <span id="login-email-error" className="field-error" role="alert">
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
              placeholder="Enter your password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              disabled={isSubmitting}
            />
            {fieldErrors.password && (
              <span id="login-password-error" className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : "Login"}
          </button>
        </form>

        <p className="card-footer">
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
      </section>
    </main>
  );
}
