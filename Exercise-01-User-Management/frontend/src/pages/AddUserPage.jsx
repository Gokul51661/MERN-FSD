import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError, userApi } from '../api/userApi';
import UserForm from '../components/UserForm';
import { useToast } from '../context/ToastContext';

export default function AddUserPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);

  const handleCreateUser = async (payload) => {
    setIsSubmitting(true);
    setServerErrors([]);
    try {
      const response = await userApi.createUser(payload);
      toast.success(response.message || 'User created successfully');
      navigate(`/users/${response.data._id}`);
    } catch (err) {
      const apiErr = extractApiError(err);
      setServerErrors(apiErr.errors.length > 0 ? apiErr.errors : [apiErr.message]);
      toast.error(apiErr.message, 'Creation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Add New User</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create a new account with strong password hashing and validated profile fields.
        </p>
      </div>

      <UserForm
        mode="create"
        serverErrors={serverErrors}
        isSubmitting={isSubmitting}
        onSubmit={handleCreateUser}
        cancelTo="/users"
      />
    </div>
  );
}
