import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createDraftRequest } from '../api/requestApi';
import Message from '../components/Message';
import {
  LOAN_TYPES,
  parseApiError,
  validateRequestForm,
} from '../utils/validators';

const INITIAL_FORM = {
  loanType: 'HOME',
  amount: '',
  tenureMonths: '',
  purpose: '',
};

export default function RequestNewPage() {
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

    const errors = validateRequestForm(form);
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
      const response = await createDraftRequest({
        loanType: form.loanType,
        amount: Number(form.amount),
        tenureMonths: Number(form.tenureMonths),
        purpose: form.purpose.trim(),
      });

      const createdId = response?.data?._id;
      const serverMessage = response?.message || 'Draft created successfully';

      if (createdId) {
        navigate(`/requests/${createdId}`, {
          replace: true,
          state: {
            message: `${serverMessage}. Draft saved. Submit it when you are ready.`,
            type: 'success',
          },
        });
      } else {
        navigate('/requests', {
          replace: true,
          state: {
            message: `${serverMessage}. Draft saved. Submit it when you are ready.`,
            type: 'success',
          },
        });
      }
    } catch (error) {
      if (error?.response?.status === 401) {
        return;
      }
      const apiError = parseApiError(error);
      setErrorMessage(apiError.message);
      if (apiError.errors.length > 0) {
        const nextFieldErrors = {};
        const extra = [];
        for (const item of apiError.errors) {
          if (item?.field && item?.message) {
            nextFieldErrors[item.field] = item.message;
          } else if (item?.message) {
            extra.push(item.message);
          }
        }
        setFieldErrors(nextFieldErrors);
        setErrorDetails(extra);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-container">
      <section className="card narrow-card" aria-labelledby="new-request-title">
        <div className="section-header">
          <div>
            <p className="eyebrow">New Loan Application</p>
            <h1 id="new-request-title" className="card-title">
              Create Draft Request
            </h1>
          </div>
          <Link to="/requests" className="btn btn-secondary btn-link">
            Back to Requests
          </Link>
        </div>

        <p className="card-subtitle">
          Save your loan request as a draft first. You can edit or discard it before submitting.
        </p>

        <Message type="error" text={errorMessage} details={errorDetails} />

        <form onSubmit={handleSubmit} noValidate className="form">
          <div className="form-group">
            <label htmlFor="req-loan-type">Loan Type</label>
            <select
              id="req-loan-type"
              name="loanType"
              value={form.loanType}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.loanType)}
            >
              {LOAN_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {fieldErrors.loanType && (
              <span className="field-error" role="alert">
                {fieldErrors.loanType}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="req-amount">Amount (10,000 – 10,000,000)</label>
            <input
              id="req-amount"
              name="amount"
              type="number"
              min="10000"
              max="10000000"
              value={form.amount}
              onChange={handleChange}
              placeholder="e.g. 500000"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.amount)}
            />
            {fieldErrors.amount && (
              <span className="field-error" role="alert">
                {fieldErrors.amount}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="req-tenure">Tenure in Months (6 – 360)</label>
            <input
              id="req-tenure"
              name="tenureMonths"
              type="number"
              min="6"
              max="360"
              step="1"
              value={form.tenureMonths}
              onChange={handleChange}
              placeholder="e.g. 60"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.tenureMonths)}
            />
            {fieldErrors.tenureMonths && (
              <span className="field-error" role="alert">
                {fieldErrors.tenureMonths}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="req-purpose">Purpose (10 – 200 characters)</label>
            <textarea
              id="req-purpose"
              name="purpose"
              rows={4}
              value={form.purpose}
              onChange={handleChange}
              placeholder="Describe the purpose of this loan..."
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.purpose)}
            />
            <span className="field-hint">
              {form.purpose.trim().length}/200 characters
            </span>
            {fieldErrors.purpose && (
              <span className="field-error" role="alert">
                {fieldErrors.purpose}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait...' : 'Save as Draft'}
          </button>
        </form>
      </section>
    </main>
  );
}
