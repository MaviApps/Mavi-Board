import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { BOOTSTRAPPED_MANAGER_EMAIL } from '../lib/firebase';
import { currentClockTime, todayIsoDate } from '../lib/validation';
import { AttendanceStatus, MemberType } from '../types/workspace';

export function AttendanceView() {
  const {
    user,
    users,
    teams,
    profile,
    isManager,
    settings,
    attendance,
    clockIn,
    clockOut,
    addAttendanceEntry,
    deleteAttendanceEntry,
  } = useWorkspace();

  const [liveTime, setLiveTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MemberType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [selectedMemberUid, setSelectedMemberUid] = useState(user?.uid || '');
  const [formName, setFormName] = useState(profile?.displayName || '');
  const [formType, setFormType] = useState<MemberType>('staff');
  const [formDept, setFormDept] = useState(profile?.department || 'Operations');
  const [formDate, setFormDate] = useState(todayIsoDate());
  const [formLogin, setFormLogin] = useState(currentClockTime());
  const [formLogout, setFormLogout] = useState('');
  const [formStatus, setFormStatus] = useState<AttendanceStatus>('present');
  const [formNotes, setFormNotes] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const today = todayIsoDate();
  const normalizedEmail = (user?.email || '').trim().toLowerCase();
  const isTopAdmin =
    normalizedEmail === BOOTSTRAPPED_MANAGER_EMAIL ||
    (normalizedEmail !== '' && normalizedEmail === settings.adminEmail.toLowerCase());

  const activeSession = useMemo(
    () => attendance.find((a) => a.userId === user?.uid && a.date === today && !a.logoutTime),
    [attendance, user?.uid, today]
  );

  const latestTodaySession = useMemo(
    () => attendance.find((a) => a.userId === user?.uid && a.date === today),
    [attendance, user?.uid, today]
  );

  // Employees reporting to this manager (or all members for top-level admin)
  const managedMembers = useMemo(() => {
    if (!isManager) return [];
    if (isTopAdmin) return users;
    return users.filter((u) => u.managerId === user?.uid || u.uid === user?.uid);
  }, [isManager, isTopAdmin, users, user?.uid]);

  const managedMemberStatuses = useMemo(() => {
    return managedMembers.map((member) => {
      const todayRec = attendance.find((a) => a.userId === member.uid && a.date === today);
      return {
        member,
        todayRec,
      };
    });
  }, [managedMembers, attendance, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((rec) => {
      if (typeFilter !== 'all' && rec.memberType !== typeFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (teamFilter !== 'all' && (rec.teamId || '') !== teamFilter) return false;
      if (dateFilter && rec.date !== dateFilter) return false;
      if (!q) return true;
      return (
        rec.userName.toLowerCase().includes(q) ||
        rec.department.toLowerCase().includes(q) ||
        (rec.teamName || '').toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q) ||
        rec.date.includes(q)
      );
    });
  }, [attendance, search, typeFilter, statusFilter, teamFilter, dateFilter]);

  const formatDuration = (mins: number) => {
    if (!mins) return 'Active';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  const handleSelectMemberForLog = (uid: string) => {
    setSelectedMemberUid(uid);
    const found = users.find((u) => u.uid === uid);
    if (found) {
      setFormName(found.displayName);
      setFormDept(found.department);
      setFormType(found.role === 'student' ? 'student' : 'staff');
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMember = users.find((u) => u.uid === selectedMemberUid);
    await addAttendanceEntry({
      userId: targetMember?.uid || user?.uid,
      userName: formName || targetMember?.displayName || profile?.displayName || 'Member',
      memberType: formType,
      department: formDept || targetMember?.department || 'Operations',
      date: formDate,
      loginTime: formLogin,
      logoutTime: formLogout,
      status: formLogout ? 'checked_out' : formStatus,
      notes: formNotes,
      teamId: targetMember?.teamId ?? profile?.teamId ?? '',
      teamName: targetMember?.teamName ?? profile?.teamName ?? '',
      managerId: targetMember?.managerId || (isManager ? user?.uid : profile?.managerId) || '',
    });
    setFormNotes('');
    setFormLogout('');
    setShowAddForm(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-attendance-${today}.csv`,
      ['Member', 'Team', 'Type', 'Department', 'Date', 'Login Time', 'Logout Time', 'Duration (min)', 'Status', 'Notes'],
      filtered.map((r) => [
        r.userName,
        r.teamName || '—',
        r.memberType,
        r.department,
        r.date,
        r.loginTime,
        r.logoutTime || 'Active',
        r.durationMinutes,
        r.status,
        r.notes,
      ])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Student & Office Attendance Report',
      subtitle: `Filtered Records: ${filtered.length} · Generated ${today}`,
      filename: `mavi-attendance-${today}.pdf`,
      landscape: true,
      summaryItems: [
        { label: 'Total Logs', value: String(filtered.length) },
        { label: 'Staff Logs', value: String(filtered.filter((r) => r.memberType === 'staff').length) },
        { label: 'Student Logs', value: String(filtered.filter((r) => r.memberType === 'student').length) },
        { label: 'Active Sessions', value: String(filtered.filter((r) => !r.logoutTime).length) },
      ],
      headers: ['Member', 'Team', 'Department', 'Date', 'Login', 'Logout', 'Duration', 'Status'],
      rows: filtered.map((r) => [
        r.userName,
        r.teamName || '—',
        r.department,
        r.date,
        r.loginTime,
        r.logoutTime || 'Active',
        formatDuration(r.durationMinutes),
        r.status.replace('_', ' '),
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Attendance & Quick Time Logs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isManager
              ? 'Monitor login/logout timestamps for every employee assigned under your management'
              : 'Track your daily login/logout times and session logs'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSession ? (
            <button
              type="button"
              onClick={() => clockOut(activeSession)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Clock Out ({activeSession.loginTime})
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                clockIn(
                  profile?.role === 'student' ? 'student' : 'staff',
                  profile?.department || 'Operations',
                  'present',
                  'Quick workspace check-in'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-brand rounded-lg transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Quick Clock In
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Entry
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Quick Login Time & Live Check-In Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Live Clock ({today})</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {liveTime}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {profile?.teamName ? `Team: ${profile.teamName}` : profile?.department || 'Operations'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Your Login Time Today</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1.5">
            {latestTodaySession?.loginTime || 'Not Logged In'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeSession
              ? 'Session active now'
              : latestTodaySession?.logoutTime
              ? `Checked out at ${latestTodaySession.logoutTime}`
              : 'Click Quick Clock In to log'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Clocked-In Now</p>
          <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {attendance.filter((a) => a.date === today && !a.logoutTime).length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Out of {attendance.filter((a) => a.date === today).length} check-ins today
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isManager ? 'Employees Under You' : 'Total Logged Sessions'}
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {isManager ? managedMembers.length : attendance.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isManager ? `${teams.length} active team(s)` : 'Visible personal logs'}
          </p>
        </div>
      </section>

      {/* Manager Team Daily Snapshot */}
      {isManager && managedMemberStatuses.length > 0 && (
        <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-brand" />
              <h2 className="text-sm font-display font-semibold">
                Team Login Times Today ({today})
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Showing {managedMemberStatuses.length} member(s) under your oversight
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-2.5 px-4">Employee</th>
                  <th className="py-2.5 px-4">Team & Dept</th>
                  <th className="py-2.5 px-4">Login Time</th>
                  <th className="py-2.5 px-4">Logout Time</th>
                  <th className="py-2.5 px-4">Today Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {managedMemberStatuses.map(({ member, todayRec }) => (
                  <tr key={member.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {member.displayName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {member.teamName ? `${member.teamName} · ` : ''}{member.department}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {todayRec?.loginTime || '—'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {todayRec ? (todayRec.logoutTime || 'Active') : '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      {todayRec ? (
                        <span
                          className={`font-medium capitalize ${
                            todayRec.logoutTime
                              ? 'text-slate-600 dark:text-slate-300'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {todayRec.logoutTime ? 'Checked Out' : `Clocked In (${todayRec.status})`}
                        </span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          Not Logged In Yet
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Add Manual Attendance Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">Record Attendance Session</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {isManager && users.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Select Team Member
                </label>
                <select
                  value={selectedMemberUid}
                  onChange={(e) => handleSelectMemberForLog(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.teamName || u.department})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Member Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Member Type
              </label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as MemberType)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="staff">Staff</option>
                {settings.businessType === 'educational_institute' && (
                  <option value="student">Student</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department / Cohort
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Login Time
              </label>
              <input
                type="time"
                required
                value={formLogin}
                onChange={(e) => setFormLogin(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Logout Time (Optional)
              </label>
              <input
                type="time"
                value={formLogout}
                onChange={(e) => setFormLogout(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as AttendanceStatus)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="present">Present</option>
                <option value="remote">Remote</option>
                <option value="late">Late</option>
                <option value="checked_out">Checked Out</option>
              </select>
            </div>

            <div className={isManager && users.length > 0 ? 'sm:col-span-2 lg:col-span-4' : ''}>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Notes
              </label>
              <input
                type="text"
                maxLength={240}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Shift or class summary..."
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
            >
              Save Attendance Record
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member, team, department, or date..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
            {(['all', 'staff', 'student'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors capitalize cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {teams.length > 0 && (
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="all">All Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="h-9 px-2.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />

          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="h-9 px-2.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              All Dates
            </button>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AttendanceStatus)}
            className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="remote">Remote</option>
            <option value="late">Late</option>
            <option value="checked_out">Checked Out</option>
          </select>
        </div>
      </div>

      {/* Data Grid */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No attendance logs match your current filters. Clock in or add a manual entry above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Team / Dept</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Login</th>
                  <th className="py-3 px-4">Logout</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{rec.userName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {rec.memberType}
                        {rec.notes ? ` · ${rec.notes}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {rec.teamName || rec.department}
                      </p>
                      {rec.teamName && (
                        <p className="text-[11px] text-slate-500">{rec.department}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {rec.date}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                      {rec.loginTime}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {rec.logoutTime || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {formatDuration(rec.durationMinutes)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          rec.status === 'present' || rec.status === 'checked_out'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : rec.status === 'late'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-brand'
                        }`}
                      >
                        {rec.status === 'checked_out' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span className="capitalize">{rec.status.replace('_', ' ')}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!rec.logoutTime && (rec.userId === user?.uid || isManager) && (
                          <button
                            type="button"
                            onClick={() => clockOut(rec)}
                            className="text-xs font-medium text-brand hover:underline cursor-pointer"
                          >
                            Clock Out
                          </button>
                        )}
                        {isManager && (
                          <button
                            type="button"
                            onClick={() => deleteAttendanceEntry(rec.id)}
                            aria-label={`Delete ${rec.userName} entry`}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
