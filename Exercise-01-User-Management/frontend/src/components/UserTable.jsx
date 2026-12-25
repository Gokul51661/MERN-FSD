import { Eye, FilterX, Pencil, Search, Trash2, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, getInitials, truncateId } from '../utils/formatters';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import LoadingSpinner from './LoadingSpinner';
import RoleBadge from './RoleBadge';

export default function UserTable({
  users = [],
  loading = false,
  error = null,
  searchTerm = '',
  roleFilter = 'ALL',
  onSearchChange,
  onRoleFilterChange,
  onClearFilters,
  onRetry,
  onDeleteRequest,
  title = 'Users Directory',
  subtitle = 'Manage registered accounts, roles, and profile details.',
}) {
  const hasFilters = Boolean(searchTerm.trim()) || roleFilter !== 'ALL';

  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query);
    return matchesRole && matchesSearch;
  });

  return (
    <section className="card overflow-hidden">
      {/* Header & Toolbar */}
      <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter by name or email..."
                aria-label="Filter users by name or email"
                className="input-field py-2 pl-9 sm:w-64"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => onRoleFilterChange(e.target.value)}
              aria-label="Filter users by role"
              className="input-field py-2 sm:w-36"
            >
              <option value="ALL">All Roles</option>
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="btn-secondary whitespace-nowrap py-2"
              >
                <FilterX className="h-4 w-4" />
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Body states */}
      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : error ? (
        <ErrorState title="Could not load users" message={error} onRetry={onRetry} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching users found' : 'No users yet'}
          description={
            hasFilters
              ? 'Try changing your search keyword or clearing the active role filter.'
              : 'Add your first user to start managing accounts from this dashboard.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={onClearFilters} className="btn-secondary">
                <FilterX className="h-4 w-4" />
                Clear filters
              </button>
            ) : (
              <Link to="/users/new" className="btn-primary">
                <UserPlus className="h-4 w-4" />
                Add New User
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    User ID
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Age
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Created Date
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredUsers.map((user) => (
                  <tr
                    key={user._id}
                    className="transition-colors duration-100 hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500 sm:px-6">
                      <span title={user._id}>{truncateId(user._id)}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                          {getInitials(user.name)}
                        </div>
                        <Link
                          to={`/users/${user._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {user.name}
                        </Link>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{user.email}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{user.age}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Link
                          to={`/users/${user._id}`}
                          title="View user"
                          aria-label={`View ${user.name}`}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/users/${user._id}/edit`}
                          title="Edit user"
                          aria-label={`Edit ${user.name}`}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(user)}
                          title="Delete user"
                          aria-label={`Delete ${user.name}`}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 sm:px-6">
            <span>
              Showing <strong className="font-semibold text-slate-700">{filteredUsers.length}</strong>{' '}
              of <strong className="font-semibold text-slate-700">{users.length}</strong> users
            </span>
            {hasFilters && <span>Filtered view</span>}
          </div>
        </>
      )}
    </section>
  );
}
