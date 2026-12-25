import {
  ArrowLeft,
  Calendar,
  Clock,
  Hash,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractApiError, userApi } from '../api/userApi';
import ConfirmModal from '../components/ConfirmModal';
import ErrorState from '../components/ErrorState';
import LoadingSpinner from '../components/LoadingSpinner';
import RoleBadge from '../components/RoleBadge';
import { useToast } from '../context/ToastContext';
import { formatDateTime, getInitials } from '../utils/formatters';

export default function UserDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userApi.getUserById(id);
      setUser(response.data);
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleConfirmDelete = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      const response = await userApi.deleteUser(user._id);
      toast.success(response.message || 'User deleted successfully');
      navigate('/users');
    } catch (err) {
      const apiErr = extractApiError(err);
      toast.error(apiErr.message, 'Delete failed');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>
      </div>

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Loading user details..." fullHeight />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState title="Could not load user details" message={error} onRetry={fetchUser} />
        </div>
      ) : user ? (
        <div className="card overflow-hidden">
          {/* Profile header */}
          <div className="flex flex-col gap-5 border-b border-slate-200 bg-slate-50/70 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-sm">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate text-2xl font-bold tracking-tight text-slate-900">
                    {user.name}
                  </h2>
                  <RoleBadge role={user.role} />
                </div>
                <p className="mt-1 truncate text-sm text-slate-600">{user.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link to={`/users/${user._id}/edit`} className="btn-primary">
                <Pencil className="h-4 w-4" />
                Edit User
              </Link>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="btn-secondary border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 sm:p-8">
            <DetailItem icon={UserIcon} label="Full Name" value={user.name} />
            <DetailItem icon={Mail} label="Email Address" value={user.email} />
            <DetailItem icon={Calendar} label="Age" value={`${user.age} years old`} />
            <DetailItem icon={ShieldCheck} label="Assigned Role" value={user.role} />
            <DetailItem
              icon={Clock}
              label="Created Date"
              value={formatDateTime(user.createdAt)}
            />
            <DetailItem
              icon={Clock}
              label="Last Updated"
              value={formatDateTime(user.updatedAt)}
            />
            <div className="sm:col-span-2">
              <DetailItem icon={Hash} label="User ID" value={user._id} mono />
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete User"
        description={
          user
            ? `Are you sure you want to permanently delete "${user.name}" (${user.email})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete User"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!isDeleting) setShowDeleteModal(false);
        }}
      />
    </div>
  );
}

function DetailItem({ icon: Icon, label, value, mono = false }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        <Icon className="h-3.5 w-3.5" />
        <span>{label}</span>
      </div>
      <p className={`mt-2 text-sm font-medium text-slate-900 ${mono ? 'break-all font-mono text-xs' : ''}`}>
        {value || '—'}
      </p>
    </div>
  );
}
