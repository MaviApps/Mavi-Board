import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { calculateDaysInclusive, todayIsoDate } from '../lib/validation';
import { LeaveRequest, LeaveStatus, LeaveType } from '../types/workspace';

export function LeaveView() {
  const {
    user,
    profile,
    settings,
    isManager,
    leaveRequests,
    submitLeaveRequest,
    decideLeaveRequest,
    deleteLeaveRequest,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'all' | LeaveStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [leaveType, setLeaveType] = useState<LeaveType>('annual');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [reason, setReason] = useState('');

  const [reviewingReq, setReviewingReq] = useState<LeaveRequest | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  const filtered = useMemo(() => {
    return leaveRequests.filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter));
  }, [leaveRequests, statusFilter]);

  const previewDays = useMemo(() => calculateDaysInclusive(startDate, endDate), [startDate, endDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) return;
    await submitLeaveRequest({ leaveType, startDate, endDate, reason });
    setReason('');
    setShowForm(false);
  };

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!reviewingReq) return;
    await decideLeaveRequest(reviewingReq, decision, reviewNote);
    setReviewingReq(null);
    setReviewNote('');
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-leave-requests-${todayIsoDate()}.csv`,
      ['Applicant', 'Department', 'Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reviewed By', 'Reason', 'Review Note'],
      filtered.map((r) => [
        r.userName,
        r.department,
        r.leaveType,
        r.startDate,
        r.endDate,
        r.daysCount,
        r.status,
        r.reviewedBy || '—',
        r.reason,
        r.reviewNote || '—',
      ])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Staff & Student Leave Management Report',
      subtitle: `Total Entries: ${filtered.length}`,
      filename: `mavi-leave-requests-${todayIsoDate()}.pdf`,
      landscape: true,
      summaryItems: [
        { label: 'Total Requests', value: String(filtered.length) },
        { label: 'Pending', value: String(filtered.filter((r) => r.status === 'pending').length) },
        { label: 'Approved', value: String(filtered.filter((r) => r.status === 'approved').length) },
        { label: 'Rejected', value: String(filtered.filter((r) => r.status === 'rejected').length) },
      ],
      headers: ['Applicant', 'Department', 'Type', 'Dates', 'Days', 'Status', 'Reviewer'],
      rows: filtered.map((r) => [
        r.userName,
        r.department,
        r.leaveType,
        `${r.startDate} → ${r.endDate}`,
        r.daysCount,
        r.status,
        r.reviewedBy || 'Pending',
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Leave Management & Approvals
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Submit time-off applications and process manager approval workflows with instant notifications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Apply for Leave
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

      {/* Submit Leave Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-display font-semibold">New Leave Application</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Routed for Manager Approval:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {profile?.managerName || settings.adminEmail}
                </strong>
                {profile?.teamName ? ` · Team: ${profile.teamName}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Leave Type
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="annual">Annual Leave</option>
                <option value="sick">Sick / Medical</option>
                <option value="academic">Academic / Conference</option>
                <option value="personal">Personal</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Computed Duration
              </label>
              <div className="h-10 px-3 flex items-center text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/70">
                {previewDays} day(s)
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Reason / Handover Notes
            </label>
            <textarea
              required
              minLength={3}
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Provide context or coverage plan..."
              className="w-full p-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
            >
              Submit Request
            </button>
          </div>
        </form>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
              statusFilter === status
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No leave requests found under this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4 text-right">Days</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Review Details</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{req.userName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {req.teamName ? `${req.teamName} · ` : ''}{req.department}
                        {req.managerName ? ` · Mgr: ${req.managerName}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-700 dark:text-slate-300">
                      {req.leaveType}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {req.startDate} → {req.endDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-900 dark:text-slate-100">
                      {req.daysCount}d
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize ${
                          req.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : req.status === 'rejected'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {req.status === 'approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : req.status === 'rejected' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{req.reason}</p>
                      {req.reviewedBy && (
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          By {req.reviewedBy} · {req.reviewNote}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {isManager && req.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingReq(req);
                              setReviewNote('');
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-brand rounded-md cursor-pointer"
                          >
                            Review
                          </button>
                        )}
                        {(isManager || (req.userId === user?.uid && req.status === 'pending')) && (
                          <button
                            type="button"
                            onClick={() => deleteLeaveRequest(req.id)}
                            aria-label={`Delete leave request from ${req.userName}`}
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

      {/* Manager Approval Decision Modal */}
      {reviewingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50">
          <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-display font-semibold">Review Leave Request</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {reviewingReq.userName} · {reviewingReq.leaveType} ({reviewingReq.daysCount} days)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingReq(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-mono tabular-nums">
                Period: {reviewingReq.startDate} to {reviewingReq.endDate}
              </p>
              <p>Reason: {reviewingReq.reason}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Manager Decision Note
              </label>
              <input
                type="text"
                maxLength={300}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional note for staff member..."
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDecision('rejected')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleDecision('approved')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Approve Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
