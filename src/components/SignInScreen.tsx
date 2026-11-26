import React, { useState } from 'react';
import {
  ArrowRight,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { MINI_GUARDIAN_IMAGE } from '../lib/themes';

export function SignInScreen() {
  const {
    user,
    needsEmailVerification,
    accessDeniedReason,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    refreshAuthUser,
    logoutUser,
    authError,
    authNotice,
    isDarkMode,
    toggleDarkMode,
    settings,
  } = useWorkspace();

  const [authTab, setAuthTab] = useState<'google' | 'email'>('google');
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(fullName, email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090E1A] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-16 px-6 lg:px-12 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <img
            src={settings.logoUrl || MINI_GUARDIAN_IMAGE}
            alt={settings.brandName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
          />
          <span className="font-display font-semibold text-base tracking-tight">
            {settings.brandName}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-4 py-2 text-sm font-medium text-white bg-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Auth Card */}
          <section className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-8 lg:p-10 flex flex-col justify-between space-y-6">
            {accessDeniedReason ? (
              <div className="space-y-5 my-auto">
                <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
                  <ShieldAlert className="w-6 h-6 shrink-0" />
                  <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                    Authorized Email Required
                  </h1>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {accessDeniedReason}
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Signed in as: {user?.email}
                </p>
                <button
                  type="button"
                  onClick={logoutUser}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-brand rounded-lg cursor-pointer"
                >
                  Sign Out & Switch Account
                </button>
              </div>
            ) : needsEmailVerification ? (
              <div className="space-y-5 my-auto">
                <div className="flex items-center gap-3 text-brand">
                  <Mail className="w-6 h-6 shrink-0" />
                  <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                    Verify Your Email Address
                  </h1>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  A verification link was sent to <strong>{user?.email}</strong>. Open your Zoho Mail or inbox, click the link, and then refresh your status below.
                </p>
                {authError && (
                  <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                    {authError}
                  </p>
                )}
                {authNotice && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">{authNotice}</p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={refreshAuthUser}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-brand rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    I Verified My Email
                  </button>
                  <button
                    type="button"
                    onClick={resendVerificationEmail}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    Resend Link
                  </button>
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="px-4 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Use Another Account
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <p className="text-xs font-medium text-brand tracking-wide">
                    {settings.businessType === 'small_business'
                      ? 'Business Operations · Attendance & Multi-Currency Sales'
                      : 'Academic & Operations · Attendance, Syllabus & Sales'}
                  </p>
                  <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                    Sign In to {settings.brandName}
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sign in with Google or any authorized organization email (Zoho Mail, custom domain, or Outlook). Admins oversee team attendance, approvals, branding, and sales.
                  </p>
                </div>

                {/* Auth Mode Switcher */}
                <div className="space-y-4">
                  <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-lg w-fit">
                    <button
                      type="button"
                      onClick={() => setAuthTab('google')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        authTab === 'google'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Google Sign-In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('email')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        authTab === 'email'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Any Mail ID (Zoho / Custom)
                    </button>
                  </div>

                  {authTab === 'google' ? (
                    <div className="space-y-3 pt-1">
                      <button
                        type="button"
                        onClick={signInWithGoogle}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 text-sm font-semibold text-white bg-brand rounded-lg transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Continue with Google Sign-In
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Works with any Gmail or Google Workspace domain account.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleEmailSubmit} className="space-y-3">
                      {isSignUp && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={80}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your name"
                            className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Email Address (Zoho Mail, Company Domain, etc.)
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@yourcompany.com"
                          className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-brand rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          <Lock className="w-4 h-4" />
                          {submitting
                            ? 'Processing...'
                            : isSignUp
                            ? 'Create Account & Verify'
                            : 'Sign In with Email'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsSignUp((p) => !p)}
                          className="text-xs font-medium text-brand hover:underline cursor-pointer"
                        >
                          {isSignUp ? 'Already have an account? Sign in' : 'First time? Register mail ID'}
                        </button>
                      </div>
                    </form>
                  )}

                  {authError && (
                    <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed" role="alert">
                      {authError}
                    </p>
                  )}
                  {authNotice && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
                      {authNotice}
                    </p>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time Firestore persistence · Admin-gated visibility · Multi-currency & PDF/CSV ready
                </p>
              </>
            )}
          </section>

          {/* Right: Mini Guardian Watching Card */}
          <aside className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[380px] flex flex-col justify-end">
            <img
              src={settings.showMiniGuardian ? MINI_GUARDIAN_IMAGE : settings.logoUrl || MINI_GUARDIAN_IMAGE}
              alt={settings.showMiniGuardian ? 'Mini Guardian watching over workspace security and attendance' : settings.brandName}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
            <div className="relative p-6 space-y-2 text-white">
              <p className="text-xs font-mono text-emerald-400">
                {settings.showMiniGuardian ? 'Mini Guardian · Active Watch' : `${settings.brandName} · Secure Portal`}
              </p>
              <h2 className="text-lg font-display font-semibold">
                Protected Workspace Operations
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                Attendance check-ins, team leave approvals, documents, and role-gated access verified for your organization.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
