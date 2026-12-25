export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

export const NETWORK_ERROR_MESSAGE = "Cannot reach the server. Please try again.";
export const SESSION_EXPIRED_MESSAGE = "Session expired. Please log in again.";
export const REGISTER_SUCCESS_MESSAGE = "Registration successful. Please log in.";

export function validateEmail(email) {
  const trimmed = String(email ?? "").trim();
  if (!trimmed) {
    return "Email is required";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Please provide a valid email address";
  }
  return "";
}

export function validateRegisterForm({ name, email, password, age }) {
  const errors = {};

  if (!String(name ?? "").trim()) {
    errors.name = "Name is required";
  }

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordStr = String(password ?? "");
  if (!passwordStr) {
    errors.password = "Password is required";
  } else if (passwordStr.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (!PASSWORD_REGEX.test(passwordStr)) {
    errors.password =
      "Password must contain uppercase, lowercase, and special characters";
  }

  const ageStr = String(age ?? "").trim();
  if (!ageStr) {
    errors.age = "Age is required";
  } else if (!/^-?\d+$/.test(ageStr)) {
    errors.age = "Age must be a whole integer";
  } else if (Number(ageStr) < 18) {
    errors.age = "Age must be at least 18";
  }

  return errors;
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!String(password ?? "")) {
    errors.password = "Password is required";
  }

  return errors;
}

export function extractApiError(error, fallbackMessage = "Request failed. Please try again.") {
  if (!error || !error.response) {
    return {
      status: null,
      message: NETWORK_ERROR_MESSAGE,
      errors: [],
      isNetworkError: true,
    };
  }

  const { status, data } = error.response;
  const backendMessage =
    data && typeof data.message === "string" && data.message.trim()
      ? data.message
      : fallbackMessage;

  const backendErrors =
    data && Array.isArray(data.errors) ? data.errors : [];

  return {
    status,
    message: backendMessage,
    errors: backendErrors,
    isNetworkError: false,
  };
}
