export const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const truncateId = (id = '') => {
  if (!id || id.length <= 10) return id || '—';
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
};

export const isRecentlyCreated = (dateString, days = 7) => {
  if (!dateString) return false;
  const created = new Date(dateString).getTime();
  if (Number.isNaN(created)) return false;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return created >= cutoff;
};
