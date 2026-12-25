export default function StatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase();
  const className = `status-badge status-${normalized.toLowerCase()}`;

  return <span className={className}>{normalized || 'UNKNOWN'}</span>;
}
