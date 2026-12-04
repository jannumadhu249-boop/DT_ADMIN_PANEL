import React, { useState, useEffect, useRef } from 'react';
import ReferralsReportView from '../ReferralReport/ReferralReportView';
import { URLS } from '../../url';

const getAuthToken = () => {
  const keys = ['authToken', 'token', 'adminToken', 'accessToken', 'jwt'];
  for (const key of keys) {
    const value = sessionStorage.getItem(key) || localStorage.getItem(key);
    if (value) return value;
  }
  throw new Error('Authentication token not found. Please log in.');
};

export default function ReferralsReport({ selectedYear, setSelectedYear }) {
  // ---------- Filter state ----------
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearchTerm, setAppliedSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  // ---------- Data states ----------
  const [referralsData, setReferralsData] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 20, totalRecords: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resolvedYear, setResolvedYear] = useState({ label: '', id: '' });
  const requestIdRef = useRef(0);

  // ---------- OTP state ----------
  const [unmaskedFields, setUnmaskedFields] = useState({});
  const [verificationFieldKey, setVerificationFieldKey] = useState(null);
  const [verificationItemId, setVerificationItemId] = useState(null);
  const [verificationType, setVerificationType] = useState(null);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);
  const [isVerifying, setIsVerifying] = useState(false);
  const [success, setSuccess] = useState('');

  // ---------- View List Modal state ----------
  const [showViewListModal, setShowViewListModal] = useState(false);
  const [selectedReferrer, setSelectedReferrer] = useState(null);
  const [viewListLoading, setViewListLoading] = useState(false);

  // ---------- Payment state ----------
  const [payAmount, setPayAmount] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState('');
  const [paymentError, setPaymentError] = useState('');

  // ---------- Derived numeric year ----------
  // can never show a different year than the navbar/sidebar.
  const numericYear = selectedYear ? selectedYear.replace('TY', '') : '';

  // Resolve the year row for the selected label, adopting the API's current
  // year when the shell has no selection (e.g. straight after a page refresh).
  useEffect(() => {
    let isMounted = true;

    const applyResolvedYear = (label, id) => {
      setResolvedYear(prev => (prev.label === label && prev.id === id ? prev : { label, id }));
    };

    const resolveYear = async () => {
      const wanted = selectedYear ? selectedYear.replace('TY', '') : '';
      try {
        const token = getAuthToken();
        const res = await fetch(URLS.GetYears, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const result = await res.json();
        if (!isMounted) return;
        if (!result.success || !Array.isArray(result.data) || result.data.length === 0) {
          throw new Error('No tax years returned.');
        }

        const found = wanted ? result.data.find(y => String(y.name) === wanted) : null;
        if (!found) {
          const fallback = result.data.find(y => y.current_year) || result.data[0];
          applyResolvedYear(String(fallback.name), fallback._id || '');
          setSelectedYear(`TY${fallback.name}`);
          return;
        }

        applyResolvedYear(String(found.name), found._id || '');
      } catch (err) {
        if (!isMounted) return;
        console.warn('Error fetching year ID in ReferralsReport:', err);
        if (wanted) applyResolvedYear(wanted, '');
        else setError('Unable to resolve the current tax year. Please refresh.');
      }
    };

    resolveYear();
    return () => { isMounted = false; };
  }, [selectedYear, setSelectedYear]);

  // ---------- API calls ----------
  const fetchReferrals = async (pageNum = 1, searchEmail = searchTerm, from = dateFrom, to = dateTo, yr = numericYear, yearId = resolvedYear.id) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const token = getAuthToken();
      const currentYearNum = yr || numericYear;

      const trimmedSearch = (searchEmail || '').trim();
      // const isEmailSearch = trimmedSearch.includes('@');

      const body = {
        page: pageNum,
        limit,
        search: trimmedSearch,
        // name: !isEmailSearch ? trimmedSearch : '',
        from_date: from || '',
        to_date: to || '',
        year: currentYearNum,
        year_id: yearId || ''
      };

      const response = await fetch(URLS.GetReferalReport, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (requestIdRef.current !== requestId) return;

      if (result.success) {
        const rawMembers = Array.isArray(result.data) ? result.data : [];

        const mapped = rawMembers.map((item, idx) => ({
          sNo: (pageNum - 1) * limit + idx + 1,
          _id: item._id,
          memberId: item.member_id || item._id,
          name: item.my_name || '—',
          email: item.my_email || '—',
          referralsCount: item.num_people ?? 0,
          dollarsEarned: item.amount || 0,
          balance: item.amount || 0
        }));

        setReferralsData(mapped);
        setPagination(result.pagination || {
          currentPage: pageNum,
          limit,
          totalRecords: mapped.length,
          totalPages: Math.ceil(mapped.length / limit)
        });
      } else {
        setError(result.message || 'Failed to fetch referrals.');
      }
    } catch (err) {
      if (requestIdRef.current === requestId) setError(err.message || 'Network error.');
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  };

  const fetchMemberReferrals = async (memberId, memberName, memberEmail) => {
    setViewListLoading(true);
    try {
      const token = getAuthToken();
      const response = await fetch(`${URLS.ViewReferalMember}${memberId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        const rawRefs = result.data;
        const summaryData = result.summary || {};
        const member = referralsData.find(r => r.memberId === memberId);

        // Sort latest referrals on top (DESC)
        const sortedRefs = [...rawRefs].sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });

        const referrer = {
          memberId,
          name: memberName || member?.name || '—',
          referralsCount: sortedRefs.length,
          dollarsEarned: summaryData?.totalAmount ?? (member?.dollarsEarned || 0),
          paidAmount: summaryData?.paidAmount ?? 0,
          balanceAmount: summaryData?.balanceAmount ?? (member?.balance || 0),
          bonusUsed: summaryData?.bonusUsed ?? 0,
          referredMembers: sortedRefs.map(item => ({
            _id: item._id,
            friend_name: item.friend_name || '—',
            name: item.friend_name || '—',
            friend_email: item.friend_email || '—',
            email: item.friend_email || '—',
            friend_mobile: item.friend_mobile || '—',
            mobile: item.friend_mobile || '—',
            year: (typeof item.year === 'object' && item.year !== null) ? (item.year.name || '—') : (item.year || '—'),
            amount: item.amount ?? 0,
            bonus_use: Boolean(item.bonus_use),
            paidAmount: item.paid_amount ?? 0,
            status: item.status || '—',
            createdAt: item.createdAt || '—'
          }))
        };
        setSelectedReferrer(referrer);
      } else {
        throw new Error(result.message || 'Failed to fetch member referrals.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    } finally {
      setViewListLoading(false);
    }
  };

  // ---------- OTP helpers ----------
  const sendOtp = async (itemId, type) => {
    try {
      const token = getAuthToken();
      const url = type === 'member' ? URLS.RefereeSendEmailOtp : URLS.SendEmailOtp;
      const body = type === 'member' ? { _id: itemId } : { member_id: itemId }
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!result.success) {
        setOtpError(result.message || 'Failed to send OTP.');
      }
    } catch (err) {
      setOtpError(err.message || 'Network error sending OTP.');
    }
  };

  const handleFieldClick = (fieldKey, isCurrentlyUnmasked, itemId, type) => {
    if (isCurrentlyUnmasked) {
      setUnmaskedFields(prev => ({ ...prev, [fieldKey]: false }));
    } else {
      setVerificationFieldKey(fieldKey);
      setVerificationItemId(itemId);
      setVerificationType(type);
      sendOtp(itemId, type);
      setOtp(['', '', '', '', '', '']);
      setOtpError('');
      setSuccess('Verification code sent to your email.');
      setShowOtpModal(true);
    }
  };

  const handleVerifyOtp = async () => {
    const code = otp.join('');
    if (code.length < 6) {
      setOtpError('Please enter the complete 6-digit code.');
      return;
    }
    setIsVerifying(true);
    setOtpError('');
    try {
      const token = getAuthToken();
      const url = verificationType === 'member' ? URLS.RefereeVerifyEmailOtp : URLS.VerifyEmailOtp;
      const body = verificationType === 'member'
        ? { _id: verificationItemId, otp: code }
        : { _id: verificationItemId, otp: code };
      // const body = { _id: verificationItemId, otp: code }
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (result.success) {
        setUnmaskedFields(prev => ({ ...prev, [verificationFieldKey]: true }));
        setSuccess('Verified successfully!');
        setTimeout(() => {
          setShowOtpModal(false);
          setIsVerifying(false);
        }, 400);
      } else {
        setOtpError(result.message || 'Invalid OTP. Please try again.');
      }
    } catch (err) {
      setOtpError(err.message || 'Network error verifying OTP.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = () => {
    if (timeLeft > 0) return;
    setTimeLeft(30);
    sendOtp(verificationItemId, verificationType);
    setOtp(['', '', '', '', '', '']);
    setSuccess('New verification code sent.');
  };

  // ---------- Timer effect ----------
  useEffect(() => {
    if (!showOtpModal) return;
    setOtp(['', '', '', '', '', '']);
    setTimeLeft(30);
    setOtpError('');
    setSuccess('Verification code sent to your email.');
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showOtpModal]);

  // ---------- Fetch once the year label and its id are known ----------
  // A single request per resolved year: the effect waits for the resolver
  // instead of firing once with an empty year_id and again when it arrives.
  useEffect(() => {
    if (!numericYear || resolvedYear.label !== numericYear) return;
    setPage(1);
    setDateFrom('');
    setDateTo('');
    setSearchTerm('');
    setAppliedSearchTerm('');
    fetchReferrals(1, '', '', '', numericYear, resolvedYear.id);
  }, [numericYear, resolvedYear]);

  // ---------- Handlers ----------
  const handleSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearchTerm(searchTerm);
    fetchReferrals(1, searchTerm, dateFrom, dateTo, numericYear);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setAppliedSearchTerm('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    fetchReferrals(1, '', '', '', numericYear);
  };

  const handleAddPayment = async () => {
    const amount = parseFloat(payAmount);
    if (!payAmount || Number.isNaN(amount) || amount <= 0) {
      setPaymentSuccess('');
      setPaymentError('Please enter a valid amount.');
      return;
    }
    const balance = Number(selectedReferrer?.balanceAmount || 0);
    if (balance > 0 && amount > balance) {
      setPaymentSuccess('');
      setPaymentError(`Amount cannot exceed the pending balance of $${balance}.`);
      return;
    }
    if (!selectedReferrer?.memberId) {
      setPaymentSuccess('');
      setPaymentError('Member ID not found.');
      return;
    }

    setPaymentError('');
    setPaymentSuccess('');
    setPaymentLoading(true);

    try {
      const token = getAuthToken();
      const response = await fetch(URLS.UpdateReferralPayment, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          member_id: selectedReferrer.memberId,
          amount
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || `HTTP ${response.status}`);
      }

      const nextPaid = Math.round((Number(selectedReferrer.paidAmount || 0) + amount) * 100) / 100;
      const nextBalance = Math.max(0, Math.round((Number(selectedReferrer.balanceAmount || 0) - amount) * 100) / 100);

      setSelectedReferrer(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          paidAmount: result.summary?.paidAmount ?? nextPaid,
          balanceAmount: result.summary?.balanceAmount ?? nextBalance,
          bonusUsed: result.summary?.bonusUsed ?? prev.bonusUsed
        };
      });

      setReferralsData(prev =>
        prev.map(item =>
          item.memberId === selectedReferrer.memberId
            ? { ...item, balance: result.summary?.balanceAmount ?? nextBalance }
            : item
        )
      );

      setPaymentSuccess(result.message || `Payment of $${amount.toFixed(2)} recorded for ${selectedReferrer?.name || 'referrer'}.`);
      setPayAmount('');
    } catch (err) {
      setPaymentError(err.message || 'Network error recording payment.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleViewList = (referrer) => {
    setSelectedReferrer({
      memberId: referrer.memberId,
      name: referrer.name || '—',
      referralsCount: referrer.referralsCount || 0,
      dollarsEarned: referrer.dollarsEarned || 0,
      paidAmount: 0,
      balanceAmount: referrer.balance || 0,
      bonusUsed: 0,
      referredMembers: []
    });
    setShowViewListModal(true);
    setPayAmount('');
    setPaymentSuccess('');
    setPaymentError('');
    fetchMemberReferrals(referrer.memberId, referrer.name);
  };

  const handleCloseViewList = () => {
    setShowViewListModal(false);
    setSelectedReferrer(null);
    setPayAmount('');
    setPaymentSuccess('');
    setPaymentError('');
  };

  const getMaskedEmail = (email) => {
    if (!email) return '—';
    const parts = email.split('@');
    if (parts.length > 1) {
      return `XXXXXXXXXX@${parts[1]}`;
    }
    return `XXXXXXXXXX.${email.split('.').pop()}`;
  };

  // Client-side search matching by name or email (only applied on Submit/Reset)
  const displayedReferrals = appliedSearchTerm
    ? referralsData.filter(r =>
        (r.name && r.name.toLowerCase().includes(appliedSearchTerm.toLowerCase())) ||
        (r.email && r.email.toLowerCase().includes(appliedSearchTerm.toLowerCase()))
      )
    : referralsData;

  // ---------- Render ----------
  return (
    <ReferralsReportView
      // Filter
      searchTerm={searchTerm}
      setSearchTerm={setSearchTerm}
      dateFrom={dateFrom}
      setDateFrom={setDateFrom}
      dateTo={dateTo}
      setDateTo={setDateTo}
      handleSubmit={handleSubmit}
      handleResetFilters={handleResetFilters}
      // Data
      filteredReferrals={displayedReferrals}
      numericYear={numericYear}
      loading={loading}
      error={error}
      pagination={pagination}
      onPageChange={(newPage) => {
        setPage(newPage);
        fetchReferrals(newPage, appliedSearchTerm, dateFrom, dateTo, numericYear);
      }}
      // OTP
      showOtpModal={showOtpModal}
      setShowOtpModal={setShowOtpModal}
      otp={otp}
      otpError={otpError}
      timeLeft={timeLeft}
      isVerifying={isVerifying}
      success={success}
      handleOtpChange={setOtp}
      handleVerifyOtp={handleVerifyOtp}
      handleResend={handleResend}
      handleFieldClick={handleFieldClick}
      getMaskedEmail={getMaskedEmail}
      unmaskedFields={unmaskedFields}
      // View List
      showViewListModal={showViewListModal}
      selectedReferrer={selectedReferrer}
      handleViewList={handleViewList}
      handleCloseViewList={handleCloseViewList}
      viewListLoading={viewListLoading}
      // Payment
      payAmount={payAmount}
      setPayAmount={setPayAmount}
      paymentLoading={paymentLoading}
      paymentSuccess={paymentSuccess}
      paymentError={paymentError}
      setPaymentError={setPaymentError}
      handleAddPayment={handleAddPayment}
    />
  );
}