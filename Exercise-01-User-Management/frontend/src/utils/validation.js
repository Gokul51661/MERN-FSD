export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_RULES = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    id: 'uppercase',
    label: 'One uppercase letter (A-Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'lowercase',
    label: 'One lowercase letter (a-z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'special',
    label: 'One special character (!@#$...)',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export const validatePasswordValue = (value, { required = true } = {}) => {
  if (!value) {
    return required ? 'Password is required' : true;
  }
  if (value.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/[a-z]/.test(value)) {
    return 'Password must contain at least one lowercase letter';
  }
  if (!/[^A-Za-z0-9]/.test(value)) {
    return 'Password must contain at least one special character';
  }
  return true;
};
