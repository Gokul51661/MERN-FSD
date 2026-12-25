export const LOAN_TYPES = ['HOME', 'PERSONAL', 'EDUCATION', 'VEHICLE'];

export const USER_STATUS_FILTERS = [
  'ALL',
  'DRAFT',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
];

export const ADMIN_STATUS_FILTERS = [
  'ALL',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

export const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Please try again.';
export const SESSION_EXPIRED_MESSAGE = 'Session expired. Please log in again.';

export function validateRegisterForm({ name, email, password, age }) {
  const errors = {};

  if (!String(name ?? '').trim()) {
    errors.name = 'Name is required';
  }

  const trimmedEmail = String(email ?? '').trim();
  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address';
  }

  const passwordStr = String(password ?? '');
  if (!passwordStr) {
    errors.password = 'Password is required';
  } else if (passwordStr.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (!PASSWORD_REGEX.test(passwordStr)) {
    errors.password =
      'Password must contain uppercase, lowercase, and special characters';
  }

  const ageStr = String(age ?? '').trim();
  if (!ageStr) {
    errors.age = 'Age is required';
  } else if (!/^-?\d+$/.test(ageStr)) {
    errors.age = 'Age must be a whole integer';
  } else if (Number(ageStr) < 18) {
    errors.age = 'Age must be at least 18';
  }

  return errors;
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  const trimmedEmail = String(email ?? '').trim();
  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address';
  }

  if (!String(password ?? '')) {
    errors.password = 'Password is required';
  }

  return errors;
}

export function validateRequestForm({ loanType, amount, tenureMonths, purpose }) {
  const errors = {};

  if (!loanType) {
    errors.loanType = 'Loan type is required';
  } else if (!LOAN_TYPES.includes(loanType)) {
    errors.loanType = 'Loan type must be HOME, PERSONAL, EDUCATION, or VEHICLE';
  }

  const amountStr = String(amount ?? '').trim();
  const amountNum = Number(amountStr);
  if (!amountStr) {
    errors.amount = 'Amount is required';
  } else if (Number.isNaN(amountNum)) {
    errors.amount = 'Amount must be a valid number';
  } else if (amountNum < 10000) {
    errors.amount = 'Amount must be at least 10000';
  } else if (amountNum > 10000000) {
    errors.amount = 'Amount must not exceed 10000000';
  }

  const tenureStr = String(tenureMonths ?? '').trim();
  if (!tenureStr) {
    errors.tenureMonths = 'Tenure is required';
  } else if (!/^-?\d+$/.test(tenureStr)) {
    errors.tenureMonths = 'Tenure must be a whole number of months';
  } else {
    const tenureNum = Number(tenureStr);
    if (tenureNum < 6) {
      errors.tenureMonths = 'Tenure must be at least 6 months';
    } else if (tenureNum > 360) {
      errors.tenureMonths = 'Tenure must not exceed 360 months';
    }
  }

  const trimmedPurpose = String(purpose ?? '').trim();
  if (!trimmedPurpose) {
    errors.purpose = 'Purpose is required';
  } else if (trimmedPurpose.length < 10) {
    errors.purpose = 'Purpose must be at least 10 characters';
  } else if (trimmedPurpose.length > 200) {
    errors.purpose = 'Purpose must not exceed 200 characters';
  }

  return errors;
}

export function validateRemarks(remarks, { required = false } = {}) {
  const trimmed = String(remarks ?? '').trim();
  if (required && !trimmed) {
    return 'Remarks are required when rejecting a request';
  }
  if (trimmed.length > 300) {
    return 'Remarks must not exceed 300 characters';
  }
  return '';
}

export function parseApiError(error, fallbackMessage = 'Request failed. Please try again.') {
  if (!error || !error.response) {
    return {
      status: null,
      message: NETWORK_ERROR_MESSAGE,
      errors: [],
    };
  }

  const { status, data } = error.response;
  const message =
    data && typeof data.message === 'string' && data.message.trim()
      ? data.message
      : fallbackMessage;
  const errors = data && Array.isArray(data.errors) ? data.errors : [];

  return { status, message, errors };
}

export function formatCurrency(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '-';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(value) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
