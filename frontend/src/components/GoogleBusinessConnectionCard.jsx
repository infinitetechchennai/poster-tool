import React, { useEffect, useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Building2,
  ExternalLink
} from 'lucide-react';
import { backendApi } from '../services/backendApi';

const ACCESS_BADGE_MAP = {
  approved: { label: 'API Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending_approval: { label: 'Pending Google API Approval', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  pending_verification: { label: 'Connected (Verify Location/API)', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  insufficient_permissions: { label: 'Insufficient Permissions', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  not_configured: { label: 'OAuth Env Not Configured', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  not_connected: { label: 'Not Connected', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  error: { label: 'Authorization Error', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
};

export default function GoogleBusinessConnectionCard({ onShowToast }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [locations, setLocations] = useState([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    const data = await backendApi.getGoogleStatus();
    setStatus(data);
    if (data?.account_id) setSelectedAccountId(data.account_id);
    if (data?.location_id) setSelectedLocationId(data.location_id);
    setLoading(false);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthState = params.get('google_oauth');
    const oauthMsg = params.get('message');
    if (oauthState === 'success') {
      onShowToast?.({ type: 'success', message: 'Google Business Profile connected!' });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (oauthState === 'error') {
      onShowToast?.({ type: 'error', message: `Google OAuth failed: ${oauthMsg || 'Unknown error'}` });
      window.history.replaceState({}, '', window.location.pathname);
    }
    loadStatus();
  }, []);

  const handleConnect = async () => {
    try {
      const res = await backendApi.startGoogleOAuth();
      if (res?.auth_url) {
        window.location.href = res.auth_url;
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Could not start Google OAuth.' });
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect Google Business Profile? Scheduled Google posts will not publish until reconnected.')) {
      return;
    }
    try {
      await backendApi.disconnectGoogle();
      setAccounts([]);
      setLocations([]);
      setSelectedAccountId('');
      setSelectedLocationId('');
      await loadStatus();
      onShowToast?.({ type: 'info', message: 'Google Business Profile disconnected.' });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to disconnect.' });
    }
  };

  const handleFetchAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const res = await backendApi.getGoogleAccounts();
      const list = res.accounts || [];
      setAccounts(list);
      if (list.length > 0) {
        const defaultAcc = list.find((a) => a.account_id === selectedAccountId) || list[0];
        setSelectedAccountId(defaultAcc.account_id);
        await handleFetchLocations(defaultAcc.account_id);
      } else {
        onShowToast?.({ type: 'warning', message: 'No Google Business Profile accounts found for this Google user.' });
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to load Google accounts.' });
      await loadStatus();
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleFetchLocations = async (accountId) => {
    if (!accountId) return;
    setLoadingLocations(true);
    try {
      const res = await backendApi.getGoogleLocations(accountId);
      const list = res.locations || [];
      setLocations(list);
      if (list.length > 0) {
        const match = list.find((l) => l.location_id === selectedLocationId) || list[0];
        setSelectedLocationId(match.location_id);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to load locations.' });
      await loadStatus();
    } finally {
      setLoadingLocations(false);
    }
  };

  const handleSaveLocation = async () => {
    const acc = accounts.find((a) => a.account_id === selectedAccountId);
    const loc = locations.find((l) => l.location_id === selectedLocationId);
    if (!acc || !loc) {
      onShowToast?.({ type: 'error', message: 'Please select both an account and a location.' });
      return;
    }
    setSavingLocation(true);
    try {
      await backendApi.selectGoogleLocation({
        account_id: acc.account_id,
        account_name: acc.account_name,
        location_id: loc.location_id,
        location_name: loc.title,
        location_address: loc.address || ''
      });
      await loadStatus();
      onShowToast?.({ type: 'success', message: `Saved location: ${loc.title}` });
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Failed to save location.' });
    } finally {
      setSavingLocation(false);
    }
  };

  const badge = ACCESS_BADGE_MAP[status?.api_access_status || 'not_configured'] || ACCESS_BADGE_MAP.not_configured;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-display font-bold text-lg shadow-md shrink-0">
            G
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-bold text-slate-900 text-base">
                Google Business Profile (Official API)
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              OAuth 2.0 integration for Google Search & Maps Local Posts (What&apos;s New, Offer, Event).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {status?.connected ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={loading || !status?.oauth_configured}
              onClick={handleConnect}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Connect Google Account</span>
            </button>
          )}
        </div>
      </div>

      {/* OAuth not configured notice */}
      {!loading && !status?.oauth_configured && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Backend Google OAuth credentials not configured</span>
            <span>
              Set <code className="font-mono bg-amber-100 px-1 rounded">GOOGLE_CLIENT_ID</code> and{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">GOOGLE_CLIENT_SECRET</code> in{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">backend/.env</code> to enable Google OAuth 2.0.
            </span>
          </div>
        </div>
      )}

      {/* Last error notice */}
      {status?.last_error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Google API / Authorization Notice</span>
            <span>{status.last_error}</span>
          </div>
        </div>
      )}

      {/* Connected Account & Location Selector */}
      {status?.connected && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Connected Account</span>
              <span className="font-semibold text-slate-900 mt-0.5 block">
                {status.google_email || 'Authenticated Google User'}
              </span>
              {status.account_name && (
                <span className="text-[11px] text-slate-600 block mt-0.5">
                  Account: {status.account_name} ({status.account_id})
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Selected Business Location</span>
              {status.location_name ? (
                <>
                  <span className="font-semibold text-emerald-700 mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{status.location_name}</span>
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    ID: {status.location_id} {status.location_address ? `• ${status.location_address}` : ''}
                  </span>
                </>
              ) : (
                <span className="text-amber-700 font-semibold mt-0.5 block">
                  No location selected yet — fetch accounts &amp; locations below.
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loadingAccounts}
              onClick={handleFetchAccounts}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAccounts ? 'animate-spin' : ''}`} />
              <span>{accounts.length > 0 ? 'Refresh Accounts & Locations' : 'Load Business Accounts & Locations'}</span>
            </button>
          </div>

          {accounts.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    <span>Google Business Account</span>
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => {
                      setSelectedAccountId(e.target.value);
                      handleFetchLocations(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.account_id} value={acc.account_id}>
                        {acc.account_name} ({acc.account_id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>Business Location</span>
                  </label>
                  <select
                    value={selectedLocationId}
                    onChange={(e) => setSelectedLocationId(e.target.value)}
                    disabled={loadingLocations || locations.length === 0}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  >
                    {locations.length === 0 ? (
                      <option value="">No locations found</option>
                    ) : (
                      locations.map((loc) => (
                        <option key={loc.location_id} value={loc.location_id}>
                          {loc.title} {loc.address ? `— ${loc.address}` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={savingLocation || !selectedLocationId}
                onClick={handleSaveLocation}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
              >
                {savingLocation ? 'Saving...' : 'Save Selected Location'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
