import { Check, Eye, EyeOff, Loader2, Save, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import {
  EMAIL_REGEX,
  PASSWORD_RULES,
  validatePasswordValue,
} from '../utils/validation';

export default function UserForm({
  mode = 'create',
  defaultValues = null,
  serverErrors = [],
  isSubmitting = false,
  onSubmit,
  cancelTo = '/users',
}) {
  const isEdit = mode === 'edit';
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      age: '',
      role: 'USER',
    },
    mode: 'onTouched',
  });

  useEffect(() => {
    if (defaultValues) {
      reset({
        name: defaultValues.name || '',
        email: defaultValues.email || '',
        password: '',
        age: defaultValues.age ?? '',
        role: defaultValues.role || 'USER',
      });
    }
  }, [defaultValues, reset]);

  const passwordValue = watch('password') || '';

  const handleFormSubmit = (values) => {
    const payload = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      age: Number(values.age),
      role: values.role,
    };

    if (!isEdit || (values.password && values.password.length > 0)) {
      payload.password = values.password;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="card p-6 sm:p-8">
      {serverErrors.length > 0 && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <p className="font-semibold">Please fix the following errors:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {serverErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Full Name */}
        <div className="md:col-span-2">
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-700">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="name"
            type="text"
            placeholder="Enter full name"
            autoComplete="name"
            className={`input-field ${errors.name ? 'input-error' : ''}`}
            aria-invalid={Boolean(errors.name)}
            {...register('name', {
              required: 'Full name is required',
              validate: (value) => value.trim().length > 0 || 'Full name cannot be empty',
            })}
          />
          {errors.name && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name.message}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
            Email Address <span className="text-rose-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            className={`input-field ${errors.email ? 'input-error' : ''}`}
            aria-invalid={Boolean(errors.email)}
            {...register('email', {
              required: 'Email address is required',
              pattern: {
                value: EMAIL_REGEX,
                message: 'Please enter a valid email address',
              },
            })}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email.message}</p>
          )}
        </div>

        {/* Age */}
        <div>
          <label htmlFor="age" className="mb-1.5 block text-sm font-medium text-slate-700">
            Age <span className="text-rose-500">*</span>
          </label>
          <input
            id="age"
            type="number"
            min="18"
            placeholder="e.g. 24"
            className={`input-field ${errors.age ? 'input-error' : ''}`}
            aria-invalid={Boolean(errors.age)}
            {...register('age', {
              required: 'Age is required',
              validate: (value) => {
                const parsed = Number(value);
                if (!Number.isFinite(parsed)) return 'Age must be a valid number';
                if (parsed < 18) return 'Age must be 18 or above';
                return true;
              },
            })}
          />
          {errors.age && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.age.message}</p>
          )}
        </div>

        {/* Role */}
        <div>
          <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-slate-700">
            Role <span className="text-rose-500">*</span>
          </label>
          <select
            id="role"
            className={`input-field ${errors.role ? 'input-error' : ''}`}
            aria-invalid={Boolean(errors.role)}
            {...register('role', {
              required: 'Role is required',
              validate: (value) => ['USER', 'ADMIN'].includes(value) || 'Role must be USER or ADMIN',
            })}
          >
            <option value="USER">USER (Regular User)</option>
            <option value="ADMIN">ADMIN (Administrator)</option>
          </select>
          {errors.role && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.role.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
            {isEdit ? 'New Password (optional)' : 'Password'}{' '}
            {!isEdit && <span className="text-rose-500">*</span>}
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={isEdit ? 'Leave blank to keep current password' : 'Create a strong password'}
              className={`input-field pr-10 ${errors.password ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.password)}
              {...register('password', {
                validate: (value) => validatePasswordValue(value, { required: !isEdit }),
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password.message}</p>
          )}
        </div>

        {/* Password policy checklist */}
        {(!isEdit || passwordValue.length > 0) && (
          <div className="md:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Password requirements
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PASSWORD_RULES.map((rule) => {
                  const passed = rule.test(passwordValue);
                  return (
                    <div
                      key={rule.id}
                      className={`flex items-center gap-2 text-xs font-medium ${
                        passed ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full ${
                          passed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-400'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      {rule.label}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
        <Link to={cancelTo} className="btn-secondary">
          Cancel
        </Link>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isEdit ? (
            <Save className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {isSubmitting
            ? isEdit
              ? 'Saving Changes...'
              : 'Creating User...'
            : isEdit
              ? 'Save Changes'
              : 'Create User'}
        </button>
      </div>
    </form>
  );
}
