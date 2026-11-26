import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Database,
  Download,
  FileText,
  LogIn,
  LogOut,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { convertCurrency, formatMoney } from '../lib/currency';
import { exportTableToPdf } from '../lib/exportUtils';
import { MINI_GUARDIAN_IMAGE } from '../lib/themes';
import { todayIsoDate } from '../lib/validation';
import { ActiveTab, AttendanceStatus, MemberType } from '../types/workspace';

interface OverviewViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

export function OverviewView({ onNavigate }: OverviewViewProps) {
  const {
    user,
    profile,
    isManager,
    settings,
    attendance,
    leaveRequests,
    syllabusModules,
    documents,
    holidays,
    performanceRecords,
    salesTransactions,
    baseCurrency,
    fxRatesFromUSD,
    clockIn,
    clockOut,
    decideLeaveRequest,
    populateSampleData,
    loadingData,
  } = useWorkspace();

  const [memberType, setMemberType] = useState<MemberType>(
    profile?.role === 'student' ? 'student' : 'staff'
  );
  const [clockStatus, setClockStatus] = useState<AttendanceStatus>('present');
  const [clockNotes, setClockNotes] = useState('');
  const [seeding, setSeeding] = useState(false);

  const today = todayIsoDate();
  const isEdu = settings.businessType === 'educational_institute';

  const activeSession = useMemo(
    () =>
      attendance.find(
        (a) => a.userId === user?.uid && a.date === today && !a.logoutTime
      ),
    [attendance, user?.uid, today]
  );

  const todayAttendanceCount = useMemo(
    () => attendance.filter((a) => a.date === today).length,
    [attendance, today]
  );

  const activeClockedInCount = useMemo(
    () => attendance.filter((a) => !a.logoutTime).length,
    [attendance]
  );

  const pendingLeaves = useMemo(
    () => leaveRequests.filter((l) => l.status === 'pending'),
    [leaveRequests]
  );

  const syllabusCompletionPct = useMemo(() => {
    const totals = syllabusModules.reduce(
      (acc, m) => ({ done: acc.done + m.completedUnits, total: acc.total + m.totalUnits }),
      { done: 0, total: 0 }
    );
    return totals.total > 0 ? Math.round((totals.done / totals.total) * 100) : 0;
  }, [syllabusModules]);

  const totalRevenueBase = useMemo(() => {
    return salesTransactions
      .filter((tx) => tx.paymentStatus !== 'refunded')
      .reduce(
        (sum, tx) => sum + convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD),
        0
      );
  }, [salesTransactions, baseCurrency, fxRatesFromUSD]);

  const performanceChartData = useMemo(() => {
    return performanceRecords.slice(0, 6).map((p) => ({
      name: p.studentName.split(' ')[0],
      Assessment: p.assessmentScore,
      Project: p.projectScore,
    }));
  }, [performanceRecords]);

  const salesChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of salesTransactions) {
      if (tx.paymentStatus === 'refunded') continue;
      const converted = convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD);
      map.set(tx.currency, (map.get(tx.currency) || 0) + converted);
    }
    return Array.from(map.entries()).map(([currency, Revenue]) => ({
      name: currency,
      Revenue: Number(Revenue.toFixed(2)),
    }));
  }, [salesTransactions, baseCurrency, fxRatesFromUSD]);

  const upcomingHolidays = useMemo(
    () => holidays.filter((h) => h.date >= today).slice(0, 4),
    [holidays, today]
  );

  const isWorkspaceEmpty =
    !loadingData &&
    attendance.length === 0 &&
    leaveRequests.length === 0 &&
    documents.length === 0 &&
    holidays.length === 0 &&
    salesTransactions.length === 0;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await populateSampleData();
    } finally {
      setSeeding(false);
    }
  };

  const handleClockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await clockIn(memberType, profile?.department || 'Operations', clockStatus, clockNotes);
    setClockNotes('');
  };

  const handleExportExecutivePdf = () => {
    exportTableToPdf({
      title: `${settings.brandName} — Executive Summary`,
      subtitle: `Mode: ${isEdu ? 'Educational Institute' : 'Small Scale Business'} · Base Currency: ${baseCurrency} · Date: ${today}`,
      filename: `executive-summary-${today}.pdf`,
      summaryItems: [
        { label: "Today's Attendance", value: String(todayAttendanceCount) },
        { label: 'Pending Leaves', value: String(pendingLeaves.length) },
        {
          label: isEdu ? 'Syllabus Progress' : 'Staff Documents',
          value: isEdu ? `${syllabusCompletionPct}%` : String(documents.length),
        },
        { label: `Gross Sales (${baseCurrency})`, value: formatMoney(totalRevenueBase, baseCurrency) },
      ],
      headers: ['Item / Client', 'Category', 'Metric / Amount', 'Status'],
      rows: salesTransactions.slice(0, 10).map((s) => [
        s.clientName,
        s.category,
        formatMoney(
          convertCurrency(s.amountOriginal, s.currency, baseCurrency, fxRatesFromUSD),
          baseCurrency
        ),
        s.paymentStatus,
      ]),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {profile?.displayName || 'Team Member'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isManager ? 'Admin Full Access' : 'Member View (Personal Attendance)'} ·{' '}
            {isEdu ? 'Educational Institute Mode' : 'Small Business Mode'} · {today}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isWorkspaceEmpty && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-brand text-brand hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Populating...' : 'Populate Sample Workspace'}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportExecutivePdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Summary PDF
          </button>
        </div>
      </div>

      {/* Mini Guardian Watch Banner + Clock-In Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {settings.showMiniGuardian && (
          <section className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex items-center gap-4 p-4 text-white">
            <img
              src={MINI_GUARDIAN_IMAGE}
              alt="Mini Guardian watching operations"
              referrerPolicy="no-referrer"
              className="w-20 h-24 rounded-lg object-cover object-top border border-emerald-500/40 shrink-0"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Mini Watching</span>
              </div>
              <p className="text-sm font-display font-semibold leading-snug">
                {isManager ? 'All Team Activity Monitored' : 'Your Session Protected'}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-300">
                {activeClockedInCount} clocked in · {pendingLeaves.length} approvals
              </p>
            </div>
          </section>
        )}

        <section
          className={`${
            settings.showMiniGuardian ? 'lg:col-span-8' : 'lg:col-span-12'
          } bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-center`}
        >
          {activeSession ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Active Session · Clocked in at{' '}
                  <span className="font-mono tabular-nums">{activeSession.loginTime}</span>
                </p>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                  {activeSession.userName} ({activeSession.memberType}) · {activeSession.department}
                </h2>
                {activeSession.notes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{activeSession.notes}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => clockOut(activeSession)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Clock Out Now
              </button>
            </div>
          ) : (
            <form onSubmit={handleClockIn} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Role Type
                </label>
                <select
                  value={memberType}
                  onChange={(e) => setMemberType(e.target.value as MemberType)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="staff">Office Staff</option>
                  {isEdu && <option value="student">Student</option>}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Work Mode
                </label>
                <select
                  value={clockStatus}
                  onChange={(e) => setClockStatus(e.target.value as AttendanceStatus)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="present">On-Site Present</option>
                  <option value="remote">Remote Session</option>
                  <option value="late">Late Check-In</option>
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Session Note (Optional)
                </label>
                <input
                  type="text"
                  value={clockNotes}
                  onChange={(e) => setClockNotes(e.target.value)}
                  maxLength={240}
                  placeholder="Morning check-in focus..."
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-brand rounded-lg transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Clock In
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isManager ? "Today's Team Check-Ins" : 'Your Check-Ins Today'}
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {todayAttendanceCount}
          </p>
          <p className="text-xs text-brand mt-2 inline-flex items-center gap-1">
            View Attendance Log <ArrowRight className="w-3 h-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('leave')}
          className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Leave Queue</p>
          <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {pendingLeaves.length}
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-2 inline-flex items-center gap-1">
            {isManager ? 'Review Approvals' : 'Track Requests'} <ArrowRight className="w-3 h-3" />
          </p>
        </button>

        {isEdu ? (
          <button
            type="button"
            onClick={() => onNavigate('syllabus')}
            className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-xl p-5 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Syllabus Completion</p>
            <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-2">
              {syllabusCompletionPct}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              {isManager ? `${syllabusModules.length} workspace modules` : `${syllabusModules.length} your modules`}
            </p>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('documents')}
            className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-xl p-5 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Staff Documents</p>
            <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-2">
              {documents.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 inline-flex items-center gap-1">
              <FileText className="w-3 h-3" /> SOPs & Policies
            </p>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Business Sales ({baseCurrency})
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {formatMoney(totalRevenueBase, baseCurrency)}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-2">
            {salesTransactions.length} multi-currency invoices
          </p>
        </button>
      </section>

      {/* Main Analytics + Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                {isEdu ? 'Student Performance Snapshot' : `Multi-Currency Sales Overview (${baseCurrency})`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEdu
                  ? 'Assessment and project scores across recent cohort evaluations'
                  : 'International sales settled and converted into base reporting currency'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(isEdu ? 'performance' : 'sales')}
              className="text-xs font-medium text-brand hover:underline whitespace-nowrap cursor-pointer"
            >
              {isEdu ? 'Full Analytics' : 'Open Sales Ledger'}
            </button>
          </div>

          <div className="h-64 w-full">
            {isEdu ? (
              performanceChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Add student performance records to view interactive charts.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performanceChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#94A3B8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="Assessment" fill="var(--mavi-primary)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Project" fill="var(--mavi-accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )
            ) : salesChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                Record multi-currency invoices to visualize revenue breakdown.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94A3B8" />
                  <Tooltip
                    formatter={(val) => formatMoney(Number(val), baseCurrency)}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Right Column: Pending Leave Approvals + Upcoming Holidays */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                Pending Leave Queue
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('leave')}
                className="text-xs font-medium text-brand hover:underline cursor-pointer"
              >
                Manage All
              </button>
            </div>

            {pendingLeaves.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                No pending leave requests right now.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingLeaves.slice(0, 3).map((req) => (
                  <div key={req.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {req.userName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {req.leaveType} · {req.startDate} ({req.daysCount}d)
                      </p>
                    </div>
                    {isManager ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => decideLeaveRequest(req, 'approved', 'Approved by manager')}
                          aria-label={`Approve ${req.userName}`}
                          className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => decideLeaveRequest(req, 'rejected', 'Declined by manager')}
                          aria-label={`Reject ${req.userName}`}
                          className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                        Pending
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                Quick Login Logs
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Team Chat
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="text-xs font-medium text-brand hover:underline cursor-pointer"
                >
                  All Logs
                </button>
              </div>
            </div>

            {attendance.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
                No attendance logs recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {attendance.slice(0, 4).map((rec) => (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {rec.userName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {rec.teamName || rec.department} · {rec.date}
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                      {rec.loginTime} → {rec.logoutTime || 'Active'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                Upcoming Holidays
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('holidays')}
                className="text-xs font-medium text-brand hover:underline cursor-pointer"
              >
                Calendar
              </button>
            </div>

            {upcomingHolidays.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
                No upcoming holidays scheduled.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {upcomingHolidays.map((h) => (
                  <div key={h.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CalendarDays className="w-4 h-4 text-brand shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {h.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {h.category} · {h.appliesTo}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {h.date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
