import { RefreshCw, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { extractApiError, userApi } from '../api/userApi';
import ConfirmModal from '../components/ConfirmModal';
import UserTable from '../components/UserTable';
import { useToast } from '../context/ToastContext';

export default function UsersPage() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || 'ALL');
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null && paramSearch !== searchTerm) {
      setSearchTerm(paramSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userApi.getAllUsers();
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setRoleFilter('ALL');
    setSearchParams({});
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const response = await userApi.deleteUser(userToDelete._id);
      setUsers((prev) => prev.filter((u) => u._id !== userToDelete._id));
      toast.success(response.message || 'User deleted successfully');
      setUserToDelete(null);
    } catch (err) {
      const apiErr = extractApiError(err);
      toast.error(apiErr.message, 'Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">All Users</h2>
          <p className="mt-1 text-sm text-slate-500">
            Browse, search, and manage every registered account in MongoDB.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/users/new" className="btn-primary">
            <UserPlus className="h-4 w-4" />
            Add New User
          </Link>
        </div>
      </div>

      <UserTable
        users={users}
        loading={loading}
        error={error}
        searchTerm={searchTerm}
        roleFilter={roleFilter}
        onSearchChange={setSearchTerm}
        onRoleFilterChange={setRoleFilter}
        onClearFilters={handleClearFilters}
        onRetry={fetchUsers}
        onDeleteRequest={setUserToDelete}
      />

      <ConfirmModal
        isOpen={Boolean(userToDelete)}
        title="Delete User"
        description={
          userToDelete
            ? `Are you sure you want to permanently delete "${userToDelete.name}" (${userToDelete.email})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete User"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!isDeleting) setUserToDelete(null);
        }}
      />
    </div>
  );
}
