import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractApiError, userApi } from '../api/userApi';
import ErrorState from '../components/ErrorState';
import LoadingSpinner from '../components/LoadingSpinner';
import UserForm from '../components/UserForm';
import { useToast } from '../context/ToastContext';

export default function EditUserPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await userApi.getUserById(id);
      setUser(response.data);
    } catch (err) {
      const apiErr = extractApiError(err);
      setLoadError(apiErr.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleUpdateUser = async (payload) => {
    setIsSubmitting(true);
    setServerErrors([]);
    try {
      const response = await userApi.updateUser(id, payload);
      toast.success(response.message || 'User updated successfully');
      navigate(`/users/${id}`);
    } catch (err) {
      const apiErr = extractApiError(err);
      setServerErrors(apiErr.errors.length > 0 ? apiErr.errors : [apiErr.message]);
      toast.error(apiErr.message, 'Update failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to={id ? `/users/${id}` : '/users'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to User Details
        </Link>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Edit User</h2>
        <p className="mt-1 text-sm text-slate-500">
          Update profile details or optionally set a new password. Existing passwords are never displayed.
        </p>
      </div>

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Loading user profile..." fullHeight />
        </div>
      ) : loadError ? (
        <div className="card">
          <ErrorState title="Could not load user" message={loadError} onRetry={fetchUser} />
        </div>
      ) : (
        <UserForm
          mode="edit"
          defaultValues={user}
          serverErrors={serverErrors}
          isSubmitting={isSubmitting}
          onSubmit={handleUpdateUser}
          cancelTo={`/users/${id}`}
        />
      )}
    </div>
  );
}
