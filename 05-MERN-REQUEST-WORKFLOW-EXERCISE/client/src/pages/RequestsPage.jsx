import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { getAllRequests, getMyRequests } from '../api/requestApi';
import Loading from '../components/Loading';
import Message from '../components/Message';
import StatusBadge from '../components/StatusBadge';
import {
  ADMIN_STATUS_FILTERS,
  USER_STATUS_FILTERS,
  formatCurrency,
  formatDate,
  parseApiError,
} from '../utils/validators';

export default function RequestsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'ADMIN';
  const filterOptions = isAdmin ? ADMIN_STATUS_FILTERS : USER_STATUS_FILTERS;

  const [requests, setRequests] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [banner, setBanner] = useState(() => {
    if (location.state?.message) {
      return {
        text: location.state.message,
        type: location.state.type || 'success',
      };
    }
    return null;
  });

  useEffect(() => {
    if (location.state?.message) {
      setBanner({
        text: location.state.message,
        type: location.state.type || 'success',
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = isAdmin ? await getAllRequests() : await getMyRequests();
      setRequests(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      if (error?.response?.status === 401) {
        return;
      }
      const apiError = parseApiError(error);
      setErrorMessage(apiError.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const filteredRequests = useMemo(() => {
    if (selectedFilter === 'ALL') {
      return requests;
    }
    return requests.filter((item) => item.status === selectedFilter);
  }, [requests, selectedFilter]);

  return (
    <main className="page-container">
      <section className="card" aria-labelledby="requests-title">
        <div className="section-header">
          <div>
            <p className="eyebrow">{isAdmin ? 'Admin Review Queue' : 'My Applications'}</p>
            <h1 id="requests-title" className="card-title">
              {isAdmin ? 'All Loan Requests' : 'My Loan Requests'}
            </h1>
          </div>

          <div className="button-row">
            <Link to="/dashboard" className="btn btn-secondary btn-link">
              Dashboard
            </Link>
            {!isAdmin && (
              <Link to="/requests/new" className="btn btn-primary btn-link">
                New Request
              </Link>
            )}
          </div>
        </div>

        {banner && <Message type={banner.type} text={banner.text} />}
        <Message type="error" text={errorMessage} />

        <div className="filter-bar" role="group" aria-label="Filter by status">
          {filterOptions.map((statusOption) => (
            <button
              key={statusOption}
              type="button"
              className={`filter-chip ${
                selectedFilter === statusOption ? 'filter-chip-active' : ''
              }`}
              onClick={() => setSelectedFilter(statusOption)}
            >
              {statusOption === 'ALL' ? 'All' : statusOption}
            </button>
          ))}
        </div>

        {isLoading ? (
          <Loading text="Loading requests..." />
        ) : filteredRequests.length === 0 ? (
          <div className="empty-state">
            <p>No requests yet.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Status</th>
                  {isAdmin && <th>Requester</th>}
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((req) => (
                  <tr key={req._id}>
                    <td>{req.loanType}</td>
                    <td>{formatCurrency(req.amount)}</td>
                    <td>{req.tenureMonths} mo</td>
                    <td>
                      <StatusBadge status={req.status} />
                    </td>
                    {isAdmin && (
                      <td>
                        <div className="requester-cell">
                          <span className="requester-name">
                            {req.user?.name || '-'}
                          </span>
                          <span className="requester-email">
                            {req.user?.email || ''}
                          </span>
                        </div>
                      </td>
                    )}
                    <td>{formatDate(req.createdAt)}</td>
                    <td>
                      <Link
                        to={`/requests/${req._id}`}
                        className="table-link"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
