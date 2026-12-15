import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/SiteDataContext';
import { fetchMyEnquiries, lookupEnquiryStatus } from '../lib/firestoreService';
import { formatWhatsAppUrl } from '../lib/validation';
import { WhatsAppBrandIcon } from '../components/SocialBrandIcons';
import type { EnquiryItem, EnquiryStatus, EnquiryStatusRecord } from '../types/rikzen';

const STATUS_STEPS: { key: EnquiryStatus; label: string }[] = [
  { key: 'new', label: 'Received' },
  { key: 'reviewing', label: 'Reviewing' },
  { key: 'quoted', label: 'Quote Sent' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

const STATUS_INDEX: Record<EnquiryStatus, number> = {
  new: 0,
  reviewing: 1,
  quoted: 2,
  in_progress: 3,
  completed: 4,
  archived: 4,
};

function formatDate(ts?: { toDate?: () => Date } | null): string {
  if (!ts?.toDate) return 'Just now';
  return ts.toDate().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function TrackEnquiryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    authReady,
    loginWithGoogle,
    loginWithEmail,
    registerCustomer,
    resetPassword,
    sendVerification,
    refreshSession,
    logout,
  } = useAuth();
  const { settings } = useSiteData();

  // Enquiry ID Lookup state
  const [enquiryIdInput, setEnquiryIdInput] = useState(searchParams.get('id') || '');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [statusRecord, setStatusRecord] = useState<EnquiryStatusRecord | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  // Customer Auth state
  const [authTab, setAuthTab] = useState<'signin' | 'register' | 'reset'>('signin');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Signed-in Customer Enquiries
  const [myEnquiries, setMyEnquiries] = useState<EnquiryItem[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  const runLookup = async (idToLookup: string) => {
    const trimmed = idToLookup.trim().toUpperCase();
    if (!trimmed) return;
    setSearching(true);
    setSearchError(null);
    setSearchedOnce(true);
    try {
      const record = await lookupEnquiryStatus(trimmed);
      setStatusRecord(record);
      setSearchParams({ id: trimmed }, { replace: true });
    } catch (err) {
      setStatusRecord(null);
      setSearchError(err instanceof Error ? err.message : 'Unable to check enquiry status.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const initialId = searchParams.get('id');
    if (initialId) {
      setEnquiryIdInput(initialId.toUpperCase());
      void runLookup(initialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setMyEnquiries([]);
      return;
    }
    setLoadingMine(true);
    void fetchMyEnquiries(user.uid)
      .then(setMyEnquiries)
      .catch((err) => console.error('Failed loading user enquiries:', err))
      .finally(() => setLoadingMine(false));
  }, [user]);

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(enquiryIdInput);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      if (authTab === 'signin') {
        await loginWithEmail(authEmail, authPassword);
      } else if (authTab === 'register') {
        if (authName.trim().length < 2) {
          throw new Error('Please enter your full name.');
        }
        if (authPassword.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await registerCustomer(authName, authEmail, authPassword);
        setAuthNotice(
          'Account created! Please check your inbox and verify your email address, then click Refresh Status.',
        );
      } else {
        await resetPassword(authEmail);
        setAuthNotice('Password reset link sent. Please check your email inbox.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setAuthError(msg.replace('Firebase: ', ''));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message.replace('Firebase: ', '') : 'Google sign-in failed.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const activeStep = statusRecord ? STATUS_INDEX[statusRecord.status] ?? 0 : 0;

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 rikzen-soft-header">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <p className="text-sm font-semibold text-[#E63946]">Customer Portal</p>
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl">
            Track Your Enquiry Status
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            Enter your Enquiry ID to check real-time progress without signing in, or sign in to view
            all requests submitted under your account.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-12">
        {/* Section 1: Instant Enquiry ID Lookup */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Search className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">Check Status by Enquiry ID</h2>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Example format: <span className="font-mono text-slate-800">RKZ-261215-AB12</span>. For
            your privacy, personal contact details are never shown publicly.
          </p>

          <form
            onSubmit={handleLookupSubmit}
            className="mt-5 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={enquiryIdInput}
              onChange={(e) => setEnquiryIdInput(e.target.value.toUpperCase())}
              placeholder="Enter Enquiry ID (e.g. RKZ-261215-AB12)"
              maxLength={24}
              required
              className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? 'Checking...' : 'Track Enquiry'}</span>
            </button>
          </form>

          {searchError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {searchError}
            </div>
          )}

          {searchedOnce && !searching && !searchError && !statusRecord && (
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
              No enquiry found for <span className="font-mono font-semibold text-slate-900">{enquiryIdInput}</span>.
              Please double-check the ID or message us on WhatsApp for assistance.
            </div>
          )}

          {statusRecord && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Enquiry Reference</p>
                  <p className="mt-0.5 text-xl font-bold font-mono text-slate-900">
                    {statusRecord.enquiryId}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{statusRecord.projectCategory}</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200">
                    <Clock className="w-3.5 h-3.5" />
                    {statusRecord.status.replace('_', ' ')}
                  </span>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Last updated {formatDate(statusRecord.updatedAt || statusRecord.createdAt)}
                  </p>
                </div>
              </div>

              {/* Clean Progress Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {STATUS_STEPS.map((step, idx) => {
                  const completed = idx <= activeStep;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-medium flex items-center gap-2 ${
                        completed
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          completed ? 'text-blue-600' : 'text-slate-300'
                        }`}
                      />
                      <span className="truncate">{step.label}</span>
                    </div>
                  );
                })}
              </div>

              {statusRecord.statusNote && (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Update from RIKZEN
                  </p>
                  <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                    {statusRecord.statusNote}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={formatWhatsAppUrl(
                    settings.whatsappNumber,
                    `Hello RIKZEN, I am following up on my enquiry ${statusRecord.enquiryId}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#25D366] hover:bg-[#1fb958] transition-colors"
                >
                  <WhatsAppBrandIcon className="w-4 h-4 shrink-0" monochrome />
                  <span>Follow Up on WhatsApp</span>
                </a>
                <Link
                  to="/contact"
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Customer Account (Google & Email/Password) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <UserCircle2 className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="text-xl font-bold text-slate-900">Customer Account</h2>
                <p className="text-sm text-slate-600">
                  Sign in with Google or Email &amp; Password to automatically link and track your
                  submitted enquiries.
                </p>
              </div>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          {!authReady ? (
            <p className="mt-6 text-sm text-slate-500">Checking account session...</p>
          ) : user ? (
            <div className="mt-6 space-y-6">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {user.displayName || user.email}
                  </p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
                    user.emailVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{user.emailVerified ? 'Verified Account' : 'Email Not Verified'}</span>
                </span>
              </div>

              {!user.emailVerified ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
                  <p className="text-sm text-amber-900">
                    Please verify your email address using the link sent to{' '}
                    <span className="font-semibold">{user.email}</span> to view your linked
                    enquiries.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => void refreshSession()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>I Verified — Refresh Status</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void sendVerification().then(() =>
                          setAuthNotice('Verification email resent. Please check your inbox.'),
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Resend Verification Email</span>
                    </button>
                  </div>
                  {authNotice && <p className="text-xs text-emerald-700 font-medium">{authNotice}</p>}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-semibold text-slate-900">Your Submitted Enquiries</h3>
                    <Link
                      to="/request-quote"
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      + New Quote Request
                    </Link>
                  </div>

                  {loadingMine ? (
                    <p className="text-sm text-slate-500 py-4">Loading your enquiries...</p>
                  ) : myEnquiries.length === 0 ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
                      <p className="text-sm text-slate-600">
                        You have not submitted any enquiries while signed in yet.
                      </p>
                      <Link
                        to="/request-quote"
                        className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors"
                      >
                        Start Your Project
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {myEnquiries.map((enq) => (
                        <div
                          key={enq.id}
                          className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-semibold text-slate-900">
                                {enq.enquiryId}
                              </span>
                              <span className="text-xs font-medium uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                {enq.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-medium text-slate-800">
                              {enq.projectCategory}
                            </p>
                            {enq.statusNote && (
                              <p className="mt-1 text-xs text-slate-600">
                                Update: {enq.statusNote}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-slate-500">
                              Submitted {formatDate(enq.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEnquiryIdInput(enq.enquiryId);
                              void runLookup(enq.enquiryId);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer self-start sm:self-center"
                          >
                            View Timeline
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 max-w-md space-y-5">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors cursor-pointer"
              >
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="flex-1 h-px bg-slate-200" />
                <span>or with email</span>
                <span className="flex-1 h-px bg-slate-200" />
              </div>

              <div className="flex gap-2 border-b border-slate-200 pb-2 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signin');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    authTab === 'signin'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('reset');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    authTab === 'reset'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Reset Password
                </button>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                >
                  {authError}
                </div>
              )}
              {authNotice && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  {authNotice}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authTab === 'register' && (
                  <div>
                    <label htmlFor="cust-name" className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="cust-name"
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="cust-email" className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                {authTab !== 'reset' && (
                  <div>
                    <label htmlFor="cust-pass" className="block text-xs font-medium text-slate-700 mb-1">
                      Password
                    </label>
                    <input
                      id="cust-pass"
                      type="password"
                      required
                      minLength={6}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {authLoading
                    ? 'Please wait...'
                    : authTab === 'signin'
                    ? 'Sign In'
                    : authTab === 'register'
                    ? 'Create Customer Account'
                    : 'Send Password Reset Email'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
