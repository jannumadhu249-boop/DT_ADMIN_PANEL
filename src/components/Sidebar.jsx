import React, { useState, useEffect } from 'react';
import {
  Users,
  ChevronRight,
  ChevronDown,
  GitBranch,
  ArrowLeftRight,
  Banknote,
  Edit3,
  Monitor,
  Paperclip,
  AlertTriangle,
  Search, PhoneCall, FileUp, Send, Mail, NotebookPen, Settings, Home, MessageCircle, Shield, Loader2, X
} from 'lucide-react';
import { URLS } from '../url';
import { hasViewPermission } from '../utils/permissions';
import { ChangePasswordModal } from './PasswordModals';

/* ─────────────────────────────────────────────────────────────
   Just Uploaded Docs OTP Modal
───────────────────────────────────────────────────────────── */
function JustUploadedDocsOtpModal({ isOpen, onClose, onVerify, onResend, initialError, initialSuccess, sending }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState(initialError || '');
  const refs = Array.from({ length: 6 }, () => React.createRef());

  useEffect(() => {
    if (!isOpen) return;
    setOtp(['', '', '', '', '', '']);
    setTimeLeft(30);
    setError(initialError || '');
    setSuccess(initialSuccess || '');

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, initialError, initialSuccess]);

  if (!isOpen) return null;

  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const handleChange = (val, idx) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) refs[idx + 1].current?.focus();
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) refs[idx - 1].current?.focus();
  };

  const handleResend = async () => {
    if (timeLeft > 0 || isResending) return;
    setIsResending(true);
    setError('');
    try {
      if (onResend) await onResend();
      setTimeLeft(30);
      setOtp(['', '', '', '', '', '']);
      setSuccess('New verification code sent.');
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { setError('Please enter the complete 6-digit code.'); return; }
    setIsVerifying(true);
    setError('');
    try {
      const ok = await onVerify(code);
      if (ok) {
        setSuccess('Verified successfully!');
        setTimeout(() => {
          setIsVerifying(false);
          onClose();
        }, 400);
      } else {
        setIsVerifying(false);
        setError('Invalid verification code. Please try again.');
      }
    } catch (err) {
      setIsVerifying(false);
      setError(err.message || 'Verification failed. Please try again.');
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
    }}>
      <div style={{
        background: '#ffffff', borderRadius: '16px', maxWidth: '420px', width: '100%',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', border: '1px solid #e2e8f0',
        padding: '32px 28px', textAlign: 'center', position: 'relative'
      }}>
        <button
          onClick={onClose}
          type="button"
          style={{
            position: 'absolute', top: '16px', right: '16px', background: '#f1f5f9',
            border: 'none', borderRadius: '50%', width: '32px', height: '32px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#64748b'
          }}
        >
          <X size={16} />
        </button>

        <div style={{
          width: '56px', height: '56px', borderRadius: '14px', background: '#e0f2fe',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px'
        }}>
          <Shield size={28} color="#0076a3" />
        </div>

        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px' }}>
          Verification Required
        </h3>
        <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 20px', lineHeight: '1.4' }}>
          Enter the 6-digit OTP to access <strong>Just Uploaded Documents</strong>
        </p>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', marginBottom: '16px' }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', marginBottom: '16px' }}>
            {success}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '24px' }}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={refs[i]}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleChange(e.target.value, i)}
              onKeyDown={e => handleKeyDown(e, i)}
              style={{
                width: '44px', height: '50px', textAlign: 'center', fontSize: '20px',
                fontWeight: '700', border: digit ? '2px solid #0076a3' : '1.5px solid #cbd5e1',
                borderRadius: '10px', background: digit ? '#f0f9ff' : '#f8fafc',
                color: '#0f172a', outline: 'none'
              }}
            />
          ))}
        </div>

        <button
          onClick={handleVerify}
          disabled={isVerifying || otp.join('').length < 6 || sending}
          type="button"
          style={{
            width: '100%', padding: '12px', background: '#0076a3', color: '#fff',
            border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '600',
            cursor: isVerifying || otp.join('').length < 6 || sending ? 'not-allowed' : 'pointer',
            opacity: isVerifying || otp.join('').length < 6 || sending ? 0.6 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            marginBottom: '16px'
          }}
        >
          {isVerifying ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : null}
          {isVerifying ? 'Verifying...' : 'Verify Code'}
        </button>

        <div style={{ fontSize: '13px', color: '#64748b' }}>
          {timeLeft > 0 ? (
            <span>Resend OTP in <strong>{fmt(timeLeft)}</strong></span>
          ) : (
            <button
              onClick={handleResend}
              disabled={isResending}
              type="button"
              style={{
                background: 'none', border: 'none', color: '#0076a3', fontWeight: '600',
                cursor: 'pointer', textDecoration: 'underline', fontSize: '13px'
              }}
            >
              {isResending ? 'Sending...' : 'Resend Code'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ selectedYear = '', currentFilter = 'all-registered', onFilterChange, userPermissions, refreshKey = 0 }) {
  // canView: returns true if the user has view permission for a sidebar filter key
  // userPermissions is passed from App.jsx so the sidebar re-renders when permissions change
  const canView = (filterKey) => {
    // If userPermissions says super admin, always show
    if (userPermissions?.isSuperAdmin) return true;
    // Otherwise use the utility (reads sessionStorage)
    return hasViewPermission(filterKey);
  };
  const [openMenus, setOpenMenus] = useState({
    preprocessing: false,
    preparation: false,
    payment: false,
    clientReview: false,
    efiling: false,
    paperFiling: false
  });

  const [currentYearData, setCurrentYearData] = useState(null);
  const [yearsList, setYearsList] = useState([]);
  const [loadingYear, setLoadingYear] = useState(false);
  const [yearError, setYearError] = useState('');

  const getAuthToken = () => {
    const keys = ['authToken', 'token', 'adminToken', 'accessToken', 'jwt'];
    for (const key of keys) {
      const value = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (value) return value;
    }
    return null;
  };

  // --- Fetch current year on mount ---
  useEffect(() => {
    const controller = new AbortController();

    const fetchCurrentYear = async () => {
      setLoadingYear(true);
      setYearError('');

      // Try to get the token from storage
      const token = getAuthToken();

      if (!token) {
        setYearError('Authentication token missing.');
        setLoadingYear(false);
        return;
      }

      try {
        const [response, yearsResponse] = await Promise.all([
          fetch(URLS.GetCurrentYear, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            signal: controller.signal,
          }),
          fetch(URLS.GetYears, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            signal: controller.signal,
          }).catch(() => null)
        ]);

        if (response.status === 401) {
          // Token expired – clear storage and show error
          sessionStorage.clear();
          localStorage.clear();
          setYearError('Session expired. Please log in again.');
          setLoadingYear(false);
          return;
        }

        if (!response.ok) {
          throw new Error(`Unable to fetch current year. (${response.status})`);
        }

        const result = await response.json();

        if (!result.success || !result.data) {
          throw new Error('Invalid response for current year.');
        }

        // The API returns an object with the current year
        setCurrentYearData(result.data);
        setYearError('');

        if (yearsResponse && yearsResponse.ok) {
          const yearsResult = await yearsResponse.json();
          if (yearsResult.success && Array.isArray(yearsResult.data)) {
            setYearsList(yearsResult.data);
          }
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setYearError(error.message || 'Unable to load current year.');
        }
      } finally {
        setLoadingYear(false);
      }
    };

    fetchCurrentYear();

    return () => controller.abort();
  }, []);

  // --- Toggle menu handlers ---
  const toggleMenu = (menuKey) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  const handleItemClick = (itemId) => {
    if (onFilterChange) {
      onFilterChange(itemId);
    }
  };

  // --- Excel password (change password) ---
  const [excelPasswordOpen, setExcelPasswordOpen] = useState(false);

  // --- Just Uploaded Docs OTP Protection ---
  const [justUploadedOtpOpen, setJustUploadedOtpOpen] = useState(false);
  const [justUploadedOtpError, setJustUploadedOtpError] = useState('');
  const [justUploadedOtpSuccess, setJustUploadedOtpSuccess] = useState('');
  const [sendingJustUploadedOtp, setSendingJustUploadedOtp] = useState(false);
  const [verifyingJustUploadedOtp, setVerifyingJustUploadedOtp] = useState(false);

  // Changes the Excel export password. The API validates the current password itself:
  // 401 = wrong current password, 400 = mismatch / missing fields.
  const handleChangeExportPassword = async ({ currentPassword, newPassword, confirmPassword }) => {
    const token = getAuthToken();
    if (!token) {
      return { success: false, message: 'Session expired. Please log in again.' };
    }

    try {
      const res = await fetch(URLS.ChangeExportPassword, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      if (res.ok) {
        const result = await res.json().catch(() => ({}));
        if (result.success === false) {
          return { success: false, message: result.message || 'Unable to change the password.' };
        }

        // Keep the Excel download flow (member pages) in sync with the new password
        sessionStorage.setItem('verifiedExportPassword', newPassword);
        window.dispatchEvent(new Event('exportPasswordChanged'));

        return { success: true, message: result.message || 'Password changed successfully!' };
      }

      if (res.status === 401) {
        return { success: false, message: 'Current password is incorrect.' };
      }
      if (res.status === 400) {
        return { success: false, message: 'Passwords do not match or the new password is not valid.' };
      }

      let apiMessage = '';
      try {
        const errorBody = await res.json();
        apiMessage = errorBody?.message || errorBody?.error || '';
      } catch {
        // non-JSON error body
      }
      return { success: false, message: apiMessage || `Unable to change the password. (${res.status})` };
    } catch (err) {
      return { success: false, message: err.message || 'Unable to change the password.' };
    }
  };

  // --- Just Uploaded Docs OTP Handlers ---
  const sendJustUploadedOtp = async () => {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Session expired. Please log in again.');
    }

    try {
      const res = await fetch(URLS.SendEmailOtp, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ member_id: 'just_uploaded_access' })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to send OTP.');
      }
      return true;
    } catch (err) {
      throw new Error(err.message || 'Failed to send OTP. Please try again.');
    }
  };

  const verifyJustUploadedOtp = async (otpCode) => {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Session expired. Please log in again.');
    }

    try {
      const res = await fetch(URLS.VerifyEmailOtp, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ member_id: 'just_uploaded_access', otp: otpCode })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Invalid OTP.');
      }

      // Don't store verification - require OTP every time
      return true;
    } catch (err) {
      throw new Error(err.message || 'Invalid OTP. Please try again.');
    }
  };

  const handleJustUploadedDocsClick = async () => {
    // Always require OTP verification - no session persistence
    // Clear any previous verification
    sessionStorage.removeItem('justUploadedDocsVerified');
    sessionStorage.removeItem('justUploadedDocsVerifiedAt');

    // Show OTP modal
    setJustUploadedOtpOpen(true);
    setJustUploadedOtpError('');
    setJustUploadedOtpSuccess('');
    setSendingJustUploadedOtp(true);

    try {
      await sendJustUploadedOtp();
      setJustUploadedOtpSuccess('Verification code sent to your registered email.');
    } catch (err) {
      setJustUploadedOtpError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setSendingJustUploadedOtp(false);
    }
  };

  const [apiCounts, setApiCounts] = useState(null);
  const [justUploadedCount, setJustUploadedCount] = useState(0);
  // Query List / Messages badges: null = still loading (badge hidden), number = real API count
  const [queryListCount, setQueryListCount] = useState(null);
  const [resolvedQueryCount, setResolvedQueryCount] = useState(null);
  const [resolvedMessagesCount, setResolvedMessagesCount] = useState(null);
  const [messagesCount, setMessagesCount] = useState(null);
  const [contactUsCount, setContactUsCount] = useState(null);
  const [customerFeedbackCount, setCustomerFeedbackCount] = useState(null);

  const selectedNumericYear = String(selectedYear || '').replace(/^TY/i, '').trim();
  const matchedSelectedYear = selectedNumericYear
    ? yearsList.find(y => String(y.name) === selectedNumericYear)
    : null;
  const activeYearData = selectedNumericYear
    ? (matchedSelectedYear || (yearsList.length > 0 ? currentYearData : null))
    : currentYearData;
  const activeYearId = activeYearData?._id || '';

  // --- Fetch live sidebar counts from API ---
  useEffect(() => {
    if (!activeYearId) return undefined;
    let isMounted = true;
    const fetchCounts = async () => {
      try {
        const token = getAuthToken();

        const routeCode = ROUTE_TO_CODE[currentFilter] || "";
        const derivedFilestatus = routeCode === 'all' ? "" : routeCode;
        const payload = {
          page: 1,
          limit: 1,
          search: "",
          year_id: activeYearId,
          filestatus: derivedFilestatus,
          filter: "all",
          status_date: ""
        };
        const res = await fetch(URLS.GetAllRegistred, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const result = await res.json();
          if (isMounted && result.success && result.counts) {
            setApiCounts(result.counts);
          }
        }
      } catch (err) {
        console.warn('Sidebar count fetch error:', err);
      }
    };
    fetchCounts();

    const handleCountsRefresh = () => {
      fetchCounts();
    };
    window.addEventListener('admin-sidebar-counts-refresh', handleCountsRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('admin-sidebar-counts-refresh', handleCountsRefresh);
    };
  }, [activeYearId, currentFilter, refreshKey]);

  // --- Fetch Just Uploaded Docs count for sidebar badge ---
  useEffect(() => {
    if (!activeYearId) return undefined;
    let isMounted = true;
    const token = getAuthToken();
    if (!token) return undefined;

    const fetchJustUploadedCount = async () => {
      try {
        const res = await fetch(URLS.GetJustUploadDocs, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            page: 1,
            limit: 1,
            search: '',
            year_id: activeYearId
          })
        });
        if (res.ok) {
          const result = await res.json();
          if (isMounted && result.success && result.counts) {
            setJustUploadedCount(result.counts.totalMembers ?? result.counts.totalDocuments ?? 0);
          }
        }
      } catch (err) {
        console.warn('Sidebar just-uploaded-docs count fetch error:', err);
      }
    };

    fetchJustUploadedCount();

    const handleJustUploadedRefresh = (e) => {
      if (e?.detail?.count !== undefined) {
        setJustUploadedCount(Number(e.detail.count) || 0);
      } else {
        fetchJustUploadedCount();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchJustUploadedCount();
      }
    };

    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchJustUploadedCount();
      }
    }, 30000);

    window.addEventListener('just-uploaded-count-refresh', handleJustUploadedRefresh);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      window.removeEventListener('just-uploaded-count-refresh', handleJustUploadedRefresh);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [activeYearId, currentFilter, refreshKey]);

  // --- Fetch Query List / Messages counts for the sidebar badges ---
  // Both endpoints return { count, pagination: { totalRecords, ... }, data };
  // limit is 1 because only the totals are needed here.
  useEffect(() => {
    let isMounted = true;
    const token = getAuthToken();
    if (!token) return undefined;

    const fetchCount = async (endpoint) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ page: 1, limit: 1, search: '' })
        });
        if (!res.ok) return null;
        const result = await res.json();
        if (!result?.success) return null;
        // `count` is the value intended for the sidebar badge; pagination is the fallback
        const total = result.count ?? result.pagination?.totalRecords ?? result.totalRecords;
        return total === undefined || total === null ? null : Number(total);
      } catch (err) {
        console.warn('Sidebar query/message count fetch error:', err);
        return null;
      }
    };

    const loadCounts = async () => {
      const [queryCount, messageCount, resolvedQCount, resolvedMCount] = await Promise.all([
        fetchCount(URLS.GetQueryList),
        fetchCount(URLS.GetQueryMessages),
        fetchCount(URLS.GetResolvedQueries),
        fetchCount(URLS.GetResolvedMessages)
      ]);
      if (!isMounted) return;
      if (queryCount !== null) setQueryListCount(queryCount);
      if (messageCount !== null) setMessagesCount(messageCount);
      if (resolvedQCount !== null) setResolvedQueryCount(resolvedQCount);
      if (resolvedMCount !== null) setResolvedMessagesCount(resolvedMCount);
      if (contactUsCount !== null) setContactUsCount(contactUsCount);
      if (customerFeedbackCount !== null) setCustomerFeedbackCount(customerFeedbackCount);
    };

    loadCounts();

    // Query List / Messages pages dispatch this after a reply is sent
    const handleRefresh = () => loadCounts();
    window.addEventListener('admin-query-counts-refresh', handleRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('admin-query-counts-refresh', handleRefresh);
    };
  }, []);

  const ROUTE_TO_CODE = {
    'all-registered': 'all',
    'registered-users': 'RGO',
    'info-pending': 'BIP',
    'scheduling-pending': 'SP',
    'interview-pending': 'IP',
    'docs-pending': 'DP',
    'preparation-1': 'PP_I',
    'preparation-2': 'PP_II',
    'review-summary-1': 'TR_S_I',
    'review-summary-2': 'TR_S_II',
    'itin-files': 'ITIN',
    'revised-estimate': 'RE_ES',
    'payment-pending-efiling': 'PP_EF',
    'payable-pending-paper-filing': 'PP_PF',
    'fee-payment-received-1': 'FPR',
    'fee-payment-received-2': 'FPR_II',
    'client-review-efiling': 'CR_EF',
    'client-review-paper-filing': 'CR_PF',
    'efiling-pending-1': 'EFP_I',
    'efiling-pending-2': 'EFP_II',
    'efiled-awaiting-1': 'EF_AA_I',
    'efiled-awaiting-2': 'EF_AA_II',
    'efiled-rejected': 'EF_REJ',
    'city-return': 'C_R',
    'efiling-accepted-complete': 'EFA_FC',
    'paper-filing-pending': 'PF_P',
    'paper-filing-accepted-complete': 'PF_D',
    'cancelled': 'CANC',
  };

  const getCount = (filterKey) => {
    // Special case: Just Uploaded Docs uses its own dedicated fetch
    if (filterKey === 'just-uploaded-docs') return justUploadedCount;

    const code = ROUTE_TO_CODE[filterKey];
    if (apiCounts && code && apiCounts[code] !== undefined) {
      return apiCounts[code];
    }
    switch (filterKey) {
      case 'all-registered': return 0;
      case 'registered-users': return 0;
      case 'info-pending': return 0;
      case 'scheduling-pending': return 0;
      case 'interview-pending': return 0;
      case 'docs-pending': return 0;
      case 'preparation-1': return 0;
      case 'preparation-2': return 0;
      case 'review-summary-1': return 0;
      case 'review-summary-2': return 0;
      case 'itin-files': return 0;
      case 'revised-estimate': return 0;
      case 'payment-pending-efiling': return 0;
      case 'payable-pending-paper-filing': return 0;
      case 'fee-payment-received-1': return 0;
      case 'fee-payment-received-2': return 0;
      case 'client-review-efiling': return 0;
      case 'client-review-paper-filing': return 0;
      case 'efiling-pending-1': return 0;
      case 'efiling-pending-2': return 0;
      case 'efiled-awaiting-1': return 0;
      case 'efiled-awaiting-2': return 0;
      case 'efiled-rejected': return 0;
      case 'city-return': return 0;
      case 'efiling-accepted-complete': return 0;
      case 'paper-filing-pending': return 0;
      case 'paper-filing-accepted-complete': return 0;
      default: return 0;
    }
  };

  const displayYear = selectedYear || (activeYearData ? `TY${activeYearData.name}` : '');

  return (
    <aside className="sidebar-year">
      {/* Header */}
      <div className="sidebar-heading">
        <Users size={18} />
        <span>Tax Year - {displayYear}</span>
      </div>

      <div className="sidebar-menu-container">
        {/* All Registered */}
        {canView('all-registered') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'all-registered' ? 'active' : ''}`}
            onClick={() => handleItemClick('all-registered')}
          >
            <div className="menu-btn-left">
              <ChevronRight size={14} className="chevron-bullet" />
              <span>All Registered</span>
            </div>
            <span className="sidebar-badge">{getCount('all-registered')}</span>
          </button>
        )}

        {/* PRE-PROCESSING */}
        {(canView('registered-users') || canView('info-pending') || canView('scheduling-pending') || canView('interview-pending') || canView('docs-pending')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('preprocessing')}
            >
              <div className="menu-btn-left">
                <GitBranch size={16} className="menu-icon" />
                <span className="uppercase-label">PRE-PROCESSING</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.preprocessing ? 'open' : ''}`} />
            </button>

            {openMenus.preprocessing && (
              <div className="sidebar-submenu">
                {canView('registered-users') && (
                  <button
                    className={`submenu-item ${currentFilter === 'registered-users' ? 'active' : ''}`}
                    onClick={() => handleItemClick('registered-users')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Registered Users</span>
                    </div>
                    <span className="sidebar-badge">{getCount('registered-users')}</span>
                  </button>
                )}

                {canView('info-pending') && (
                  <button
                    className={`submenu-item ${currentFilter === 'info-pending' ? 'active' : ''}`}
                    onClick={() => handleItemClick('info-pending')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Information Pending</span>
                    </div>
                    <span className="sidebar-badge">{getCount('info-pending')}</span>
                  </button>
                )}

                {canView('scheduling-pending') && (
                  <button
                    className={`submenu-item ${currentFilter === 'scheduling-pending' ? 'active' : ''}`}
                    onClick={() => handleItemClick('scheduling-pending')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Scheduling Pending</span>
                    </div>
                    <span className="sidebar-badge">{getCount('scheduling-pending')}</span>
                  </button>
                )}

                {canView('interview-pending') && (
                  <button
                    className={`submenu-item ${currentFilter === 'interview-pending' ? 'active' : ''}`}
                    onClick={() => handleItemClick('interview-pending')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Interview Pending</span>
                    </div>
                    <span className="sidebar-badge">{getCount('interview-pending')}</span>
                  </button>
                )}

                {canView('docs-pending') && (
                  <button
                    className={`submenu-item ${currentFilter === 'docs-pending' ? 'active' : ''}`}
                    onClick={() => handleItemClick('docs-pending')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Documents Pending</span>
                    </div>
                    <span className="sidebar-badge">{getCount('docs-pending')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* PREPARATION */}
        {(canView('preparation-1') || canView('preparation-2') || canView('review-summary-1') || canView('review-summary-2') || canView('itin-files') || canView('revised-estimate')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('preparation')}
            >
              <div className="menu-btn-left">
                <ArrowLeftRight size={16} className="menu-icon" />
                <span className="uppercase-label">PREPARATION</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.preparation ? 'open' : ''}`} />
            </button>

            {openMenus.preparation && (
              <div className="sidebar-submenu">
                {canView('preparation-1') && (
                  <button
                    className={`submenu-item ${currentFilter === 'preparation-1' ? 'active' : ''}`}
                    onClick={() => handleItemClick('preparation-1')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Preparation - 1</span>
                    </div>
                    <span className="sidebar-badge">{getCount('preparation-1')}</span>
                  </button>
                )}

                {canView('preparation-2') && (
                  <button
                    className={`submenu-item ${currentFilter === 'preparation-2' ? 'active' : ''}`}
                    onClick={() => handleItemClick('preparation-2')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Preparation - 2</span>
                    </div>
                    <span className="sidebar-badge">{getCount('preparation-2')}</span>
                  </button>
                )}

                {canView('review-summary-1') && (
                  <button
                    className={`submenu-item ${currentFilter === 'review-summary-1' ? 'active' : ''}`}
                    onClick={() => handleItemClick('review-summary-1')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Review & Summary 1</span>
                    </div>
                    <span className="sidebar-badge">{getCount('review-summary-1')}</span>
                  </button>
                )}

                {canView('review-summary-2') && (
                  <button
                    className={`submenu-item ${currentFilter === 'review-summary-2' ? 'active' : ''}`}
                    onClick={() => handleItemClick('review-summary-2')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Review & Summary 2</span>
                    </div>
                    <span className="sidebar-badge">{getCount('review-summary-2')}</span>
                  </button>
                )}

                {canView('itin-files') && (
                  <button
                    className={`submenu-item ${currentFilter === 'itin-files' ? 'active' : ''}`}
                    onClick={() => handleItemClick('itin-files')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>ITIN Files</span>
                    </div>
                    <span className="sidebar-badge">{getCount('itin-files')}</span>
                  </button>
                )}

                {canView('revised-estimate') && (
                  <button
                    className={`submenu-item ${currentFilter === 'revised-estimate' ? 'active' : ''}`}
                    onClick={() => handleItemClick('revised-estimate')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Revised Estimate</span>
                    </div>
                    <span className="sidebar-badge">{getCount('revised-estimate')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* PAYMENT */}
        {(canView('payment-pending-efiling') || canView('payable-pending-paper-filing') || canView('fee-payment-received-1') || canView('fee-payment-received-2')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('payment')}
            >
              <div className="menu-btn-left">
                <Banknote size={16} className="menu-icon" />
                <span className="uppercase-label">PAYMENT</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.payment ? 'open' : ''}`} />
            </button>
            {openMenus.payment && (
              <div className="sidebar-submenu">
                {canView('payment-pending-efiling') && (
                  <button
                    className={`submenu-item ${currentFilter === 'payment-pending-efiling' ? 'active' : ''}`}
                    onClick={() => handleItemClick('payment-pending-efiling')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Payment Pending - Efiling</span>
                    </div>
                    <span className="sidebar-badge">{getCount('payment-pending-efiling')}</span>
                  </button>
                )}

                {canView('payable-pending-paper-filing') && (
                  <button
                    className={`submenu-item ${currentFilter === 'payable-pending-paper-filing' ? 'active' : ''}`}
                    onClick={() => handleItemClick('payable-pending-paper-filing')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Payment Pending - Paper filing</span>
                    </div>
                    <span className="sidebar-badge">{getCount('payable-pending-paper-filing')}</span>
                  </button>
                )}

                {canView('fee-payment-received-1') && (
                  <button
                    className={`submenu-item ${currentFilter === 'fee-payment-received-1' ? 'active' : ''}`}
                    onClick={() => handleItemClick('fee-payment-received-1')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Fee Payment Received - I</span>
                    </div>
                    <span className="sidebar-badge">{getCount('fee-payment-received-1')}</span>
                  </button>
                )}

                {canView('fee-payment-received-2') && (
                  <button
                    className={`submenu-item ${currentFilter === 'fee-payment-received-2' ? 'active' : ''}`}
                    onClick={() => handleItemClick('fee-payment-received-2')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Fee Payment Received - II</span>
                    </div>
                    <span className="sidebar-badge">{getCount('fee-payment-received-2')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* CLIENT REVIEW */}
        {(canView('client-review-efiling') || canView('client-review-paper-filing')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('clientReview')}
            >
              <div className="menu-btn-left">
                <Edit3 size={16} className="menu-icon" />
                <span className="uppercase-label">CLIENT REVIEW</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.clientReview ? 'open' : ''}`} />
            </button>

            {openMenus.clientReview && (
              <div className="sidebar-submenu">
                {canView('client-review-efiling') && (
                  <button
                    className={`submenu-item ${currentFilter === 'client-review-efiling' ? 'active' : ''}`}
                    onClick={() => handleItemClick('client-review-efiling')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Client Review - Efiling</span>
                    </div>
                    <span className="sidebar-badge">{getCount('client-review-efiling')}</span>
                  </button>
                )}

                {canView('client-review-paper-filing') && (
                  <button
                    className={`submenu-item ${currentFilter === 'client-review-paper-filing' ? 'active' : ''}`}
                    onClick={() => handleItemClick('client-review-paper-filing')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Client Review - Paper Filing</span>
                    </div>
                    <span className="sidebar-badge">{getCount('client-review-paper-filing')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* E-FILING */}
        {(canView('efiling-pending-1') || canView('efiling-pending-2') || canView('efiled-awaiting-1') || canView('efiled-awaiting-2') || canView('efiled-rejected') || canView('city-return') || canView('efiling-accepted-complete')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('efiling')}
            >
              <div className="menu-btn-left">
                <Monitor size={16} className="menu-icon" />
                <span className="uppercase-label">E-FILING</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.efiling ? 'open' : ''}`} />
            </button>

            {openMenus.efiling && (
              <div className="sidebar-submenu">
                {canView('efiling-pending-1') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiling-pending-1' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiling-pending-1')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Efiling Pending - 1</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiling-pending-1')}</span>
                  </button>
                )}

                {canView('efiling-pending-2') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiling-pending-2' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiling-pending-2')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Efiling Pending - 2</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiling-pending-2')}</span>
                  </button>
                )}

                {canView('efiled-awaiting-1') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiled-awaiting-1' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiled-awaiting-1')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>E - Filed & Awaiting Acceptance - 1</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiled-awaiting-1')}</span>
                  </button>
                )}

                {canView('efiled-awaiting-2') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiled-awaiting-2' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiled-awaiting-2')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>E - Filed & Awaiting Acceptance - 2</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiled-awaiting-2')}</span>
                  </button>
                )}

                {canView('efiled-rejected') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiled-rejected' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiled-rejected')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>E - Filed & Rejected</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiled-rejected')}</span>
                  </button>
                )}

                {canView('city-return') && (
                  <button
                    className={`submenu-item ${currentFilter === 'city-return' ? 'active' : ''}`}
                    onClick={() => handleItemClick('city-return')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>City Return</span>
                    </div>
                    <span className="sidebar-badge">{getCount('city-return')}</span>
                  </button>
                )}

                {canView('efiling-accepted-complete') && (
                  <button
                    className={`submenu-item ${currentFilter === 'efiling-accepted-complete' ? 'active' : ''}`}
                    onClick={() => handleItemClick('efiling-accepted-complete')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>E-Filing Accepted & Complete</span>
                    </div>
                    <span className="sidebar-badge">{getCount('efiling-accepted-complete')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* PAPER FILING */}
        {(canView('paper-filing-pending') || canView('paper-filing-accepted-complete')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('paperFiling')}
            >
              <div className="menu-btn-left">
                <Paperclip size={16} className="menu-icon" />
                <span className="uppercase-label">PAPER FILING</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.paperFiling ? 'open' : ''}`} />
            </button>

            {openMenus.paperFiling && (
              <div className="sidebar-submenu">
                {canView('paper-filing-pending') && (
                  <button
                    className={`submenu-item ${currentFilter === 'paper-filing-pending' ? 'active' : ''}`}
                    onClick={() => handleItemClick('paper-filing-pending')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Paper Filing Pending</span>
                    </div>
                    <span className="sidebar-badge">{getCount('paper-filing-pending')}</span>
                  </button>
                )}

                {canView('paper-filing-accepted-complete') && (
                  <button
                    className={`submenu-item ${currentFilter === 'paper-filing-accepted-complete' ? 'active' : ''}`}
                    onClick={() => handleItemClick('paper-filing-accepted-complete')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Paper Filing Done</span>
                    </div>
                    <span className="sidebar-badge">{getCount('paper-filing-accepted-complete')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* CANCELLED */}
        {canView('cancelled') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'cancelled' ? 'active' : ''}`}
            onClick={() => handleItemClick('cancelled')}
          >
            <div className="menu-btn-left">
              <AlertTriangle size={16} className="menu-icon" />
              <span className="uppercase-label">CANCELLED</span>
            </div>
            <span className="sidebar-badge">{getCount('cancelled')}</span>
          </button>
        )}

        {/* QUERY LIST */}
        {canView('query-list') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'query-list' ? 'active' : ''}`}
            onClick={() => handleItemClick('query-list')}
          >
            <div className="menu-btn-left">
              <Search size={16} className="menu-icon" />
              <span className="uppercase-label">QUERY LIST</span>
            </div>
            {queryListCount !== null && (
              <span className="sidebar-badge">{queryListCount}</span>
            )}
          </button>
        )}

        {/* RESOLVED QUERY LIST */}
        {/* {canView('resolved-queries') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'resolved-queries' ? 'active' : ''}`}
            onClick={() => handleItemClick('resolved-queries')}
          >
            <div className="menu-btn-left">
              <Search size={16} className="menu-icon" />
              <span className="uppercase-label">RESOLVED QUERY LIST</span>
            </div>
            {resolvedQueryCount !== null && (
              <span className="sidebar-badge">{resolvedQueryCount}</span>
            )}
          </button>
        )} */}

        {/* MESSAGES */}
        {canView('messages') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'messages' ? 'active' : ''}`}
            onClick={() => handleItemClick('messages')}
          >
            <div className="menu-btn-left">
              <MessageCircle size={16} className="menu-icon" />
              <span className="uppercase-label">MESSAGES</span>
            </div>
            {messagesCount !== null && (
              <span className="sidebar-badge">{messagesCount}</span>
            )}
          </button>
        )}

        {/* CONTACR US */}
        {/* {canView('contact-us') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'contact-us' ? 'active' : ''}`}
            onClick={() => handleItemClick('contact-us')}
          >
            <div className="menu-btn-left">
              <PhoneCall size={16} className="menu-icon" />
              <span className="uppercase-label">CONTACT US</span>
            </div>
            {contactUsCount !== null && (
              <span className="sidebar-badge">{contactUsCount}</span>
            )}
          </button>
        )} */}

        {/* RESOLVED MESSAGES LIST */}
        {/* {canView('resolved-messages') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'resolved-messages' ? 'active' : ''}`}
            onClick={() => handleItemClick('resolved-messages')}
          >
            <div className="menu-btn-left">
              <MessageCircle size={16} className="menu-icon" />
              <span className="uppercase-label">RESOLVED MESSAGES LIST</span>
            </div>
            {resolvedMessagesCount !== null && (
              <span className="sidebar-badge">{resolvedMessagesCount}</span>
            )}
          </button>
        )} */}

        {/* FEEDBACK REPORT */}
        {canView('customer-feedback') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'customer-feedback' ? 'active' : ''}`}
            onClick={() => handleItemClick('customer-feedback')}
          >
            <div className="menu-btn-left">
              <MessageCircle size={16} className="menu-icon" />
              <span className="uppercase-label">CUSTOMER FEEDBACK</span>
            </div>
            {customerFeedbackCount !== null && (
              <span className="sidebar-badge">{customerFeedbackCount}</span>
            )}
          </button>
        )}

        {/* CALL BACK REQUESTS */}
        {canView('call-back-requests') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'call-back-requests' ? 'active' : ''}`}
            onClick={() => handleItemClick('call-back-requests')}
          >
            <div className="menu-btn-left">
              <PhoneCall size={16} className="menu-icon" />
              <span className="uppercase-label">CALL BACK REQUESTS</span>
            </div>
            <span className="sidebar-badge">{getCount('call-back-requests')}</span>
          </button>
        )}

        {/* JUST UPLOADED DOCS */}
        {canView('just-uploaded-docs') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'just-uploaded-docs' ? 'active' : ''}`}
            onClick={handleJustUploadedDocsClick}
          >
            <div className="menu-btn-left">
              <FileUp size={16} className="menu-icon" />
              <span className="uppercase-label">JUST UPLOADED DOCS</span>
            </div>
            <span className="sidebar-badge">{getCount('just-uploaded-docs')}</span>
          </button>
        )}

        {/* SEND MAIL */}
        {canView('send-mail') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'send-mail' ? 'active' : ''}`}
            onClick={() => handleItemClick('send-mail')}
          >
            <div className="menu-btn-left">
              <Send size={16} className="menu-icon" />
              <span className="uppercase-label">SEND MAIL</span>
            </div>
          </button>
        )}

        {/* MAILGUN */}
        {canView('mailgun') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'mailgun' ? 'active' : ''}`}
            onClick={() => handleItemClick('mailgun')}
          >
            <div className="menu-btn-left">
              <Mail size={16} className="menu-icon" />
              <span className="uppercase-label">MAILGUN</span>
            </div>
          </button>
        )}

        {/* LEADS */}
        {canView('leads') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'leads' ? 'active' : ''}`}
            onClick={() => handleItemClick('leads')}
          >
            <div className="menu-btn-left">
              <Users size={16} className="menu-icon" />
              <span className="uppercase-label">LEADS</span>
            </div>
          </button>
        )}

        {/* NOTES */}
        {canView('notes') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'notes' ? 'active' : ''}`}
            onClick={() => handleItemClick('notes')}
          >
            <div className="menu-btn-left">
              <NotebookPen size={16} className="menu-icon" />
              <span className="uppercase-label">NOTES</span>
            </div>
          </button>
        )}

        {/* FBAR QUESTIONNAIRE */}
        {canView('fbar-questionnaire') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'fbar-questionnaire' ? 'active' : ''}`}
            onClick={() => handleItemClick('fbar-questionnaire')}
          >
            <div className="menu-btn-left">
              <NotebookPen size={16} className="menu-icon" />
              <span className="uppercase-label">FBAR Questionnaire</span>
            </div>
          </button>
        )}

        {/* TAX ORGANIZER */}
        {canView('tax-organizer') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'tax-organizer' ? 'active' : ''}`}
            onClick={() => handleItemClick('tax-organizer')}
          >
            <div className="menu-btn-left">
              <NotebookPen size={16} className="menu-icon" />
              <span className="uppercase-label">TAX ORGANIZER</span>
            </div>
          </button>
        )}

        {/* DASHBOARD CONTENT */}
        {canView('dashboard-content') && (
          <button
            className={`sidebar-menu-btn ${currentFilter === 'dashboard-content' ? 'active' : ''}`}
            onClick={() => handleItemClick('dashboard-content')}
          >
            <div className="menu-btn-left">
              <Home size={16} className="menu-icon" />
              <span className="uppercase-label">DASHBOARD CONTENT</span>
            </div>
          </button>
        )}

        {/* Settings */}
        {(canView('staff') || canView('role-access') || canView('excel-password')) && (
          <div className="sidebar-dropdown-group">
            <button
              className="sidebar-menu-btn dropdown-trigger"
              onClick={() => toggleMenu('settings')}
            >
              <div className="menu-btn-left">
                <Settings size={16} className="menu-icon" />
                <span className="uppercase-label">MANAGE ADMINS</span>
              </div>
              <ChevronDown size={14} className={`dropdown-arrow ${openMenus.settings ? 'open' : ''}`} />
            </button>

            {openMenus.settings && (
              <div className="sidebar-submenu">
                {canView('staff') && (
                  <button
                    className={`submenu-item ${currentFilter === 'staff' ? 'active' : ''}`}
                    onClick={() => handleItemClick('staff')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Staff</span>
                    </div>
                  </button>
                )}

                {canView('role-access') && (
                  <button
                    className={`submenu-item ${currentFilter === 'role-access' ? 'active' : ''}`}
                    onClick={() => handleItemClick('role-access')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Roles and Permissions</span>
                    </div>
                  </button>
                )}

                {canView('excel-password') && (
                  <button
                    className="submenu-item"
                    onClick={() => setExcelPasswordOpen(true)}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Excel Password</span>
                    </div>
                  </button>
                )}

                {/* RESOLVED QUERY LIST */}
                {canView('resolved-queries') && (
                  <button
                    className="submenu-item"
                    onClick={() => handleItemClick('resolved-queries')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Resolved Queries</span>
                    </div>
                    {resolvedQueryCount !== null && (
                      <span className="sidebar-badge">{resolvedQueryCount}</span>
                    )}
                  </button>
                )}

                {/* RESOLVED MESSAGES LIST */}
                {canView('resolved-messages') && (
                  <button
                    className="submenu-item"
                    onClick={() => handleItemClick('resolved-messages')}
                  >
                    <div className="menu-btn-left">
                      <ChevronRight size={12} className="chevron-bullet" />
                      <span>Resolved Messages</span>
                    </div>
                    {resolvedMessagesCount !== null && (
                      <span className="sidebar-badge">{resolvedMessagesCount}</span>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Change Excel password (admin) */}
      <ChangePasswordModal
        isOpen={excelPasswordOpen}
        onClose={() => setExcelPasswordOpen(false)}
        onSave={handleChangeExportPassword}
      />

      {/* Just Uploaded Docs OTP Modal */}
      <JustUploadedDocsOtpModal
        isOpen={justUploadedOtpOpen}
        onClose={() => {
          setJustUploadedOtpOpen(false);
          setJustUploadedOtpError('');
          setJustUploadedOtpSuccess('');
        }}
        onVerify={async (code) => {
          setVerifyingJustUploadedOtp(true);
          try {
            await verifyJustUploadedOtp(code);
            setJustUploadedOtpOpen(false);
            if (onFilterChange) {
              onFilterChange('just-uploaded-docs');
            }
            return true;
          } catch (err) {
            setJustUploadedOtpError(err.message || 'Verification failed');
            return false;
          } finally {
            setVerifyingJustUploadedOtp(false);
          }
        }}
        onResend={async () => {
          setJustUploadedOtpError('');
          await sendJustUploadedOtp();
          setJustUploadedOtpSuccess('New verification code sent.');
        }}
        initialError={justUploadedOtpError}
        initialSuccess={justUploadedOtpSuccess}
        sending={sendingJustUploadedOtp}
      />
    </aside>
  );
}