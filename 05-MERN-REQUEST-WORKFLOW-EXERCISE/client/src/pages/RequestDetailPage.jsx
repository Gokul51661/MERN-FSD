import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import {
  cancelRequest,
  decideRequestStatus,
  discardDraftRequest,
  getRequestById,
  submitDraftRequest,
  updateDraftRequest,
} from '../api/requestApi';
import ConfirmInline from '../components/ConfirmInline';
import Loading from '../components/Loading';
import Message from '../components/Message';
import StatusBadge from '../components/StatusBadge';
import {
  LOAN_TYPES,
  formatCurrency,
  formatDate,
  parseApiError,
  validateRemarks,
  validateRequestForm,
} from '../utils/validators';

export default function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'ADMIN';
  const actionRef = useRef(false);

  const [request, setRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [feedback, setFeedback] = useState(() => {
    if (location.state?.message) {
      return {
        type: location.state.type || 'success',
        text: location.state.message,
        details: [],
      };
    }
    return null;
  });

  // Inline edit state (USER + DRAFT)
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    loanType: 'HOME',
    amount: '',
    tenureMonths: '',
    purpose: '',
  });
  const [editErrors, setEditErrors] = useState({});

  // Admin remarks state (ADMIN + PENDING)
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');

  // Inline confirmation mode: null | 'submit' | 'discard' | 'cancel' | 'approve' | 'reject'
  const [confirmMode, setConfirmMode] = useState(null);

  // Separate busy flags per button/action
  const [busyActions, setBusyActions] = useState({
    edit: false,
    submit: false,
    discard: false,
    cancel: false,
    approve: false,
    reject: false,
  });

  const anyBusy = Object.values(busyActions).some(Boolean);

  useEffect(() => {
    if (location.state?.message) {
      setFeedback({
        type: location.state.type || 'success',
        text: location.state.message,
        details: [],
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const fetchDetail = useCallback(async ({ preserveFeedback = false } = {}) => {
    setIsLoading(true);
    setLoadError(null);
    if (!preserveFeedback) {
      setFeedback(null);
    }

    try {
      const response = await getRequestById(id);
      const data = response.data || null;
      setRequest(data);
      if (data) {
        setEditForm({
          loanType: data.loanType || 'HOME',
          amount: String(data.amount ?? ''),
          tenureMonths: String(data.tenureMonths ?? ''),
          purpose: data.purpose || '',
        });
      }
    } catch (error) {
      if (error?.response?.status === 401) {
        return;
      }
      const apiError = parseApiError(error);
      setRequest(null);
      setLoadError(apiError);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  function setActionBusy(action, value) {
    setBusyActions((prev) => ({ ...prev, [action]: value }));
  }

  async function runAction(actionKey, fn, { onSuccess, skipRefetch = false } = {}) {
    if (actionRef.current) {
      return;
    }

    actionRef.current = true;
    setActionBusy(actionKey, true);
    setFeedback(null);

    try {
      const response = await fn();
      setConfirmMode(null);

      if (onSuccess) {
        onSuccess(response);
      }

      if (!skipRefetch) {
        setFeedback({
          type: 'success',
          text: response?.message || 'Action completed successfully',
          details: [],
        });
        await fetchDetail({ preserveFeedback: true });
      }
    } catch (error) {
      if (error?.response?.status === 401) {
        return;
      }
      const apiError = parseApiError(error);
      setConfirmMode(null);
      setFeedback({
        type: 'error',
        text: apiError.message,
        details: apiError.errors.map((e) =>
          e?.field ? `${e.field}: ${e.message}` : e?.message || String(e)
        ),
      });

      if (apiError.status === 409) {
        await fetchDetail({ preserveFeedback: true });
      }
    } finally {
      actionRef.current = false;
      setActionBusy(actionKey, false);
    }
  }

  function handleEditChange(event) {
    const { name, value } = event.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
    if (editErrors[name]) {
      setEditErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    const errors = validateRequestForm(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    setEditErrors({});
    await runAction(
      'edit',
      () =>
        updateDraftRequest(id, {
          loanType: editForm.loanType,
          amount: Number(editForm.amount),
          tenureMonths: Number(editForm.tenureMonths),
          purpose: editForm.purpose.trim(),
        }),
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  }

  function handleOpenApprove() {
    const error = validateRemarks(remarks, { required: false });
    if (error) {
      setRemarksError(error);
      return;
    }
    setRemarksError('');
    setConfirmMode('approve');
  }

  function handleOpenReject() {
    const error = validateRemarks(remarks, { required: true });
    if (error) {
      setRemarksError(error);
      return;
    }
    setRemarksError('');
    setConfirmMode('reject');
  }

  if (isLoading) {
    return (
      <main className="page-container">
        <Loading text="Loading request details..." />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="page-container">
        <section className="card narrow-card">
          <Message type="error" text={loadError.message} />
          <div className="button-row">
            <Link to="/requests" className="btn btn-primary btn-link">
              Back to Requests
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!request) {
    return (
      <main className="page-container">
        <section className="card narrow-card">
          <Message type="error" text="Request not found" />
          <div className="button-row">
            <Link to="/requests" className="btn btn-primary btn-link">
              Back to Requests
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const isOwner = String(request.user?._id || request.user) === String(user?._id);
  const canUserEditDraft = !isAdmin && isOwner && request.status === 'DRAFT';
  const canUserCancelPending = !isAdmin && isOwner && request.status === 'PENDING';
  const canAdminDecide = isAdmin && request.status === 'PENDING';

  return (
    <main className="page-container">
      <section className="card" aria-labelledby="detail-title">
        <div className="section-header">
          <div>
            <p className="eyebrow">Request Details</p>
            <h1 id="detail-title" className="card-title">
              {request.loanType} Loan Request
            </h1>
          </div>
          <div className="button-row">
            <StatusBadge status={request.status} />
            <Link to="/requests" className="btn btn-secondary btn-link">
              Back to Requests
            </Link>
          </div>
        </div>

        {feedback && (
          <Message
            type={feedback.type}
            text={feedback.text}
            details={feedback.details}
          />
        )}

        <dl className="info-grid">
          <div className="info-item">
            <dt>Loan Type</dt>
            <dd>{request.loanType}</dd>
          </div>
          <div className="info-item">
            <dt>Amount</dt>
            <dd>{formatCurrency(request.amount)}</dd>
          </div>
          <div className="info-item">
            <dt>Tenure</dt>
            <dd>{request.tenureMonths} months</dd>
          </div>
          <div className="info-item">
            <dt>Status</dt>
            <dd>
              <StatusBadge status={request.status} />
            </dd>
          </div>
          <div className="info-item info-span-2">
            <dt>Purpose</dt>
            <dd>{request.purpose}</dd>
          </div>
          <div className="info-item">
            <dt>Requester</dt>
            <dd>
              {request.user?.name || '-'}
              {request.user?.email ? ` (${request.user.email})` : ''}
            </dd>
          </div>
          <div className="info-item">
            <dt>Created At</dt>
            <dd>{formatDate(request.createdAt)}</dd>
          </div>
          <div className="info-item">
            <dt>Submitted At</dt>
            <dd>{formatDate(request.submittedAt)}</dd>
          </div>
          <div className="info-item">
            <dt>Reviewed By</dt>
            <dd>
              {request.reviewedBy
                ? `${request.reviewedBy.name} (${request.reviewedBy.email})`
                : '-'}
            </dd>
          </div>
          <div className="info-item">
            <dt>Reviewed At</dt>
            <dd>{formatDate(request.reviewedAt)}</dd>
          </div>
          <div className="info-item info-span-2">
            <dt>Remarks</dt>
            <dd>{request.remarks || '-'}</dd>
          </div>
        </dl>

        {/* USER + DRAFT actions */}
        {canUserEditDraft && (
          <div className="actions-panel">
            {!isEditing ? (
              <div className="button-row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={anyBusy}
                  onClick={() => {
                    setConfirmMode(null);
                    setIsEditing(true);
                  }}
                >
                  Edit Draft
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={anyBusy}
                  onClick={() => setConfirmMode('submit')}
                >
                  {busyActions.submit ? 'Please wait...' : 'Submit Request'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={anyBusy}
                  onClick={() => setConfirmMode('discard')}
                >
                  {busyActions.discard ? 'Please wait...' : 'Discard Draft'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} noValidate className="edit-form">
                <h2 className="panel-title">Edit Draft</h2>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label htmlFor="edit-loanType">Loan Type</label>
                    <select
                      id="edit-loanType"
                      name="loanType"
                      value={editForm.loanType}
                      onChange={handleEditChange}
                      disabled={busyActions.edit}
                    >
                      {LOAN_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {editErrors.loanType && (
                      <span className="field-error" role="alert">
                        {editErrors.loanType}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-amount">Amount</label>
                    <input
                      id="edit-amount"
                      name="amount"
                      type="number"
                      min="10000"
                      max="10000000"
                      value={editForm.amount}
                      onChange={handleEditChange}
                      disabled={busyActions.edit}
                    />
                    {editErrors.amount && (
                      <span className="field-error" role="alert">
                        {editErrors.amount}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-tenureMonths">Tenure (months)</label>
                    <input
                      id="edit-tenureMonths"
                      name="tenureMonths"
                      type="number"
                      min="6"
                      max="360"
                      step="1"
                      value={editForm.tenureMonths}
                      onChange={handleEditChange}
                      disabled={busyActions.edit}
                    />
                    {editErrors.tenureMonths && (
                      <span className="field-error" role="alert">
                        {editErrors.tenureMonths}
                      </span>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="edit-purpose">Purpose</label>
                  <textarea
                    id="edit-purpose"
                    name="purpose"
                    rows={3}
                    value={editForm.purpose}
                    onChange={handleEditChange}
                    disabled={busyActions.edit}
                  />
                  {editErrors.purpose && (
                    <span className="field-error" role="alert">
                      {editErrors.purpose}
                    </span>
                  )}
                </div>

                <div className="button-row">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={busyActions.edit}
                  >
                    {busyActions.edit ? 'Please wait...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={busyActions.edit}
                    onClick={() => {
                      setIsEditing(false);
                      setEditErrors({});
                      setEditForm({
                        loanType: request.loanType,
                        amount: String(request.amount),
                        tenureMonths: String(request.tenureMonths),
                        purpose: request.purpose,
                      });
                    }}
                  >
                    Cancel Edit
                  </button>
                </div>
              </form>
            )}

            {confirmMode === 'submit' && (
              <ConfirmInline
                message="After submitting you cannot edit"
                confirmLabel="Yes, Submit"
                cancelLabel="Keep as Draft"
                confirmVariant="primary"
                isBusy={busyActions.submit}
                onCancel={() => setConfirmMode(null)}
                onConfirm={() => runAction('submit', () => submitDraftRequest(id))}
              />
            )}

            {confirmMode === 'discard' && (
              <ConfirmInline
                message="Are you sure you want to discard this draft? It will be hidden from your requests list."
                confirmLabel="Yes, Discard"
                cancelLabel="Keep Draft"
                confirmVariant="danger"
                isBusy={busyActions.discard}
                onCancel={() => setConfirmMode(null)}
                onConfirm={() =>
                  runAction('discard', () => discardDraftRequest(id), {
                    skipRefetch: true,
                    onSuccess: () => {
                      navigate('/requests', {
                        replace: true,
                        state: {
                          message: 'Draft discarded.',
                          type: 'success',
                        },
                      });
                    },
                  })
                }
              />
            )}
          </div>
        )}

        {/* USER + PENDING action */}
        {canUserCancelPending && (
          <div className="actions-panel">
            <div className="button-row">
              <button
                type="button"
                className="btn btn-danger"
                disabled={anyBusy}
                onClick={() => setConfirmMode('cancel')}
              >
                {busyActions.cancel ? 'Please wait...' : 'Cancel Request'}
              </button>
            </div>

            {confirmMode === 'cancel' && (
              <ConfirmInline
                message="Cancel this submitted loan request? Cancelled requests cannot be reopened."
                confirmLabel="Yes, Cancel Request"
                cancelLabel="Keep Pending"
                confirmVariant="danger"
                isBusy={busyActions.cancel}
                onCancel={() => setConfirmMode(null)}
                onConfirm={() => runAction('cancel', () => cancelRequest(id))}
              />
            )}
          </div>
        )}

        {/* ADMIN + PENDING actions */}
        {canAdminDecide && (
          <div className="actions-panel">
            <h2 className="panel-title">Admin Decision</h2>
            <div className="form-group">
              <label htmlFor="admin-remarks">
                Remarks (required when rejecting, max 300 characters)
              </label>
              <textarea
                id="admin-remarks"
                rows={3}
                value={remarks}
                onChange={(event) => {
                  setRemarks(event.target.value);
                  if (remarksError) {
                    setRemarksError('');
                  }
                }}
                placeholder="Enter review remarks..."
                disabled={anyBusy}
              />
              <span className="field-hint">{remarks.trim().length}/300 characters</span>
              {remarksError && (
                <span className="field-error" role="alert">
                  {remarksError}
                </span>
              )}
            </div>

            <div className="button-row">
              <button
                type="button"
                className="btn btn-success"
                disabled={anyBusy}
                onClick={handleOpenApprove}
              >
                {busyActions.approve ? 'Please wait...' : 'Approve'}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={anyBusy}
                onClick={handleOpenReject}
              >
                {busyActions.reject ? 'Please wait...' : 'Reject'}
              </button>
            </div>

            {confirmMode === 'approve' && (
              <ConfirmInline
                message="Approve this loan request? This decision is final."
                confirmLabel="Yes, Approve"
                cancelLabel="Back"
                confirmVariant="success"
                isBusy={busyActions.approve}
                onCancel={() => setConfirmMode(null)}
                onConfirm={() =>
                  runAction('approve', () =>
                    decideRequestStatus(id, {
                      status: 'APPROVED',
                      remarks: remarks.trim(),
                    })
                  )
                }
              />
            )}

            {confirmMode === 'reject' && (
              <ConfirmInline
                message="Reject this loan request with the entered remarks? This decision is final."
                confirmLabel="Yes, Reject"
                cancelLabel="Back"
                confirmVariant="danger"
                isBusy={busyActions.reject}
                onCancel={() => setConfirmMode(null)}
                onConfirm={() =>
                  runAction('reject', () =>
                    decideRequestStatus(id, {
                      status: 'REJECTED',
                      remarks: remarks.trim(),
                    })
                  )
                }
              />
            )}
          </div>
        )}
      </section>
    </main>
  );
}
