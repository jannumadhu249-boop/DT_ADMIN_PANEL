import React, { useState, useEffect, useCallback } from 'react';
import { URLS } from '../../url';
import { formatDate, formatDateTimeIST } from '../../utils/dateUtils';
import Pagination from '../../components/Pagination';

// Helper to get auth token – adjust based on your app's storage
const getAuthToken = () => {
    const keys = ['authToken', 'token', 'adminToken', 'accessToken', 'jwt'];
    for (const key of keys) {
        const value = sessionStorage.getItem(key) || localStorage.getItem(key);
        if (value) return value;
    }
    return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhZG1pbl9pZCI6IjZhNThiZDFjNzE1ZjE4ZTYxZDQxY2Y5MiIsImVtYWlsIjoiZGl2eWFwZW5keWFsYTA3MTdAZ21haWwuY29tIiwiYWRtaW5fc3RhZ2UiOiJzdXBlciIsImlhdCI6MTc4NDIwNDE1OCwiZXhwIjoxODE1NzQwMTU4fQ.1pjPlGU41H1G5ei3AfTEcaWk9O1eyRTG769xnpj5xts';
};

export default function ResolvedMessages() {
    const [searchEmail, setSearchEmail] = useState('');
    const [filterQuery, setFilterQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [limit] = useState(10);

    // State for API data
    const [queries, setQueries] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Local replies (keyed by query _id)
    const [replies, setReplies] = useState({});

    // Fetch queries from API
    const fetchQueries = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(URLS.GetResolvedMessages, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${getAuthToken()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    page: currentPage,
                    limit,
                    search: filterQuery,
                }),
            });

            const result = await response.json();
            if (result.success) {
                // API returns { count, pagination: { totalRecords, currentPage, limit, totalPages }, data }
                const pageInfo = result.pagination || {};
                const total = Number(pageInfo.totalRecords ?? result.totalRecords ?? result.count ?? 0);
                const pages = Number(pageInfo.totalPages ?? (Math.ceil(total / limit) || 0));

                setQueries(Array.isArray(result.data) ? result.data : []);
                setTotalRecords(total);
                setTotalPages(pages);

                // Keep the page in range when the last row of the final page is replied/removed
                if (pages > 0 && currentPage > pages) setCurrentPage(pages);
            } else {
                setError('Failed to load queries.');
            }
        } catch (err) {
            console.error('Fetch error:', err);
            setError('An error occurred while fetching queries.');
        } finally {
            setLoading(false);
        }
    }, [currentPage, limit, filterQuery]);

    // Refresh on page, search, or limit change
    useEffect(() => {
        fetchQueries();
    }, [fetchQueries]);

    // Handle search submit
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setFilterQuery(searchEmail.trim());
        setCurrentPage(1);
    };

    // Handle reply change
    const handleReplyChange = (queryId, value) => {
        setReplies(prev => ({
            ...prev,
            [queryId]: value,
        }));
    };

    // Send reply API call
    const handleSendReply = async (queryId, firstName) => {
        const text = replies[queryId];
        if (!text || !text.trim()) {
            alert('Please enter a reply message before sending.');
            return;
        }

        try {
            const response = await fetch(`${URLS.ReplyQuery}${queryId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${getAuthToken()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reply: text.trim() }),
            });

            const result = await response.json();
            if (result.success) {
                alert(`Reply sent successfully to ${firstName}!`);
                setReplies(prev => ({
                    ...prev,
                    [queryId]: '',
                }));
                fetchQueries();
                // Let the sidebar badge know a message moved to Resolved
                window.dispatchEvent(new Event('admin-query-counts-refresh'));
            } else {
                alert('Failed to send reply. Please try again.');
            }
        } catch (err) {
            console.error('Reply error:', err);
            alert('An error occurred while sending the reply.');
        }
    };

    return (
        <div className="content-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
            <div
                className="header-section"
                style={{
                    borderBottom: '1px solid var(--border-light)',
                    paddingBottom: '12px',
                    marginBottom: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                }}
            >
                <h2
                    style={{
                        fontSize: '18px',
                        fontWeight: 'bold',
                        margin: 0,
                        color: 'var(--text-dark)',
                    }}
                >
                    Resolved Message Requests
                </h2>

                <span
                    style={{
                        backgroundColor: '#e8f1fb',
                        color: '#1b62a5',
                        padding: '5px 12px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '600',
                    }}
                >
                    Total: {totalRecords}
                </span>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#333' }}>Name</label>
                    <input
                        type="text"
                        className="search-input-box"
                        placeholder="Search With Name"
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
                        cursor: 'pointer',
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
                            cursor: 'pointer',
                        }}
                    >
                        Clear
                    </button>
                )}
            </form>

            {/* Table */}
            <div className="table-responsive">
                <table className="corporate-table">
                    <thead>
                        <tr>
                            <th style={{ width: '60px' }}>S.No</th>
                            <th style={{ width: '150px' }}>Name</th>
                            <th style={{ width: '120px' }}>Mobile</th>
                            <th style={{ width: '150px' }}>Messages</th>
                            <th style={{ width: '150px' }}>Date Created</th>
                            <th style={{ width: '150px' }}>Statusd</th>
                            <th style={{ width: '280px' }}>Reply</th>
                            <th style={{ width: '150px' }}>Replied Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                                    Loading...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'red' }}>
                                    {error}
                                </td>
                            </tr>
                        ) : queries.length === 0 ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                    No queries found.
                                </td>
                            </tr>
                        ) : (
                            queries.map((query, idx) => {
                                const displayName = `${query.first_name || ''} ${query.last_name || ''}`.trim() || 'N/A';
                                const displayMobile = query.mobile || query.member?.contact_number || 'N/A';
                                const displayEmail = query.member?.email || '';
                                // Use message as comments
                                const comments = query.message || 'No comment';
                                const status = query.status;
                                const createdAt = formatDateTimeIST(query.createdAt);
                                const reply = query.reply;
                                const repliedDate = formatDateTimeIST(query.replied_at);

                                return (
                                    <tr key={query._id}>
                                        <td>{idx + 1 + (currentPage - 1) * limit}</td>
                                        <td style={{ fontWeight: '500' }}>{displayName}</td>
                                        <td>{displayMobile}</td>
                                        <td style={{ width: '150px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{comments}</td>
                                        <td style={{ color: 'var(--text-muted)' }}>{createdAt}</td>
                                        <td><span
                                            style={{
                                                display: 'inline-block',
                                                padding: '4px 10px',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                backgroundColor: status === 'Resolved' ? '#e8f5e9' : '#f1f5f9',
                                                color: status === 'Resolved' ? '#2e7d32' : '#475569',
                                            }}
                                        >
                                            {status}
                                        </span></td>

                                        <td>{reply}</td>
                                        <td style={{ width: '150px' }}>{repliedDate}</td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalRecords > 0 && (
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalRecords={totalRecords}
                    limit={limit}
                    count={queries.length}
                    onPageChange={setCurrentPage}
                />
            )}
        </div>
    );
}