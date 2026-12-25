export default function ConfirmInline({
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep',
  confirmVariant = 'primary',
  isBusy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="confirm-inline" role="region" aria-label="Confirmation">
      <p className="confirm-inline-text">{message}</p>
      <div className="confirm-inline-actions">
        <button
          type="button"
          className={`btn btn-${confirmVariant}`}
          disabled={isBusy}
          onClick={onConfirm}
        >
          {isBusy ? 'Please wait...' : confirmLabel}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={isBusy}
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
      </div>
    </div>
  );
}
