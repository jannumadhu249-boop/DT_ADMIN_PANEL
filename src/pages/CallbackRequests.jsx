import React, { useState, useEffect, useCallback } from 'react';
import { URLS } from '../url';
import { formatDate, formatDateTimeIST } from '../utils/dateUtils';
import Pagination from '../components/Pagination';

const getAuthToken = () => {
  const keys = ['authToken', 'token', 'adminToken', 'accessToken', 'jwt'];
  for (const key of keys) {
    const value = sessionStorage.getItem(key) || localStorage.getItem(key);
    if (value) return value;
  }
  throw new Error('Authentication token not found. Please log in.');
};

export default function CallbackRequests() {
  const [searchEmail, setSearchEmail] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 20;

  // API data states
  const [requests, setRequests] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCallbackRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const response = await fetch(URLS.GetCallbackRequests, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          page: currentPage,
          limit,
          search: filterQuery,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      if (result.success) {
        const pageInfo = result.pagination || {};
        const total = Number(pageInfo.totalRecords ?? result.totalRecords ?? 0);
        const pages = Number(pageInfo.totalPages ?? (Math.ceil(total / limit) || 0));

        setRequests(Array.isArray(result.data) ? result.data : []);
        setTotalRecords(total);
        setTotalPages(pages);

        if (pages > 0 && currentPage > pages) {
          setCurrentPage(pages);
        }
      } else {
        setError(result.message || 'Failed to load callback requests.');
      }
    } catch (err) {
      console.error('Fetch callback requests error:', err);
      setError(err.message || 'An error occurred while fetching callback requests.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, filterQuery]);

  useEffect(() => {
    fetchCallbackRequests();
  }, [fetchCallbackRequests]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilterQuery(searchEmail.trim());
    setCurrentPage(1);
  };

  return (
    <div className="content-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
      <div className="header-section" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '12px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0, color: 'var(--text-dark)' }}>Callback Requests</h2>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#333' }}>Search</label>
          <input
            type="text"
            className="search-input-box"
            placeholder="Search by Name or Email"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
            style={{ width: '220px' }}
          />
        </div>
        <button
          type="submit"
          className="btn"
          style={{
            backgroundColor: '#1b62a5',
            color: '#fff',
            border: 'none',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: '600',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer'
          }}
        >
          Submit
        </button>
        {filterQuery && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSearchEmail('');
              setFilterQuery('');
              setCurrentPage(1);
            }}
            style={{
              backgroundColor: '#6c757d',
              color: '#fff',
              border: 'none',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: '600',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer'
            }}
          >
            Clear
          </button>
        )}
      </form>

      {/* Table Section */}
      <div className="table-responsive">
        <table className="corporate-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>S.No</th>
              <th style={{ width: '150px' }}>Name</th>
              <th style={{ width: '180px' }}>Email</th>
              <th style={{ width: '130px' }}>Mobile</th>
              <th style={{ width: '150px' }}>Subject</th>
              <th>Comments</th>
              <th style={{ width: '150px' }}>Date Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                  Loading...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'red' }}>
                  {error}
                </td>
              </tr>
            ) : requests.length > 0 ? (
              requests.map((req, idx) => (
                <tr key={req._id || idx}>
                  <td>{(currentPage - 1) * limit + idx + 1}</td>
                  <td style={{ fontWeight: '500' }}>{req.name || '—'}</td>
                  <td>
                    {req.email ? (
                      <a href={`mailto:${req.email}`} style={{ color: '#0076a3', textDecoration: 'none' }}>
                        {req.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{req.mobile || '—'}</td>
                  <td>{req.subject || '—'}</td>
                  <td style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>{req.message || '—'}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{req.createdAt ? formatDateTimeIST(req.createdAt) : '—'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  No callback requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Row */}
      {totalRecords > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalRecords={totalRecords}
          limit={limit}
          count={requests.length}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
