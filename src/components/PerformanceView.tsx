import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { todayIsoDate } from '../lib/validation';
import { PerformanceStatus, StudentPerformance } from '../types/workspace';

export function PerformanceView() {
  const {
    user,
    isManager,
    performanceRecords,
    savePerformanceRecord,
    deletePerformanceRecord,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [cohortFilter, setCohortFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PerformanceStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [studentName, setStudentName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [cohort, setCohort] = useState('Cohort Alpha');
  const [subject, setSubject] = useState('');
  const [term, setTerm] = useState('Fall 2026');
  const [attendanceRate, setAttendanceRate] = useState(90);
  const [assessmentScore, setAssessmentScore] = useState(85);
  const [projectScore, setProjectScore] = useState(88);
  const [overallGrade, setOverallGrade] = useState('B+');
  const [status, setStatus] = useState<PerformanceStatus>('on_track');
  const [remarks, setRemarks] = useState('');

  const cohorts = useMemo(
    () => Array.from(new Set(performanceRecords.map((r) => r.cohort))).sort(),
    [performanceRecords]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return performanceRecords.filter((r) => {
      if (cohortFilter !== 'all' && r.cohort !== cohortFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q)
      );
    });
  }, [performanceRecords, search, cohortFilter, statusFilter]);

  const metrics = useMemo(() => {
    const len = filtered.length || 1;
    const avgAssessment = Math.round(
      filtered.reduce((sum, r) => sum + r.assessmentScore, 0) / len
    );
    const avgProject = Math.round(filtered.reduce((sum, r) => sum + r.projectScore, 0) / len);
    const avgAttendance = Math.round(
      filtered.reduce((sum, r) => sum + r.attendanceRate, 0) / len
    );
    return {
      count: filtered.length,
      avgAssessment: filtered.length ? avgAssessment : 0,
      avgProject: filtered.length ? avgProject : 0,
      avgAttendance: filtered.length ? avgAttendance : 0,
    };
  }, [filtered]);

  const barChartData = useMemo(
    () =>
      filtered.slice(0, 10).map((r) => ({
        name: r.studentName.split(' ')[0],
        Assessment: r.assessmentScore,
        Project: r.projectScore,
        Attendance: r.attendanceRate,
      })),
    [filtered]
  );

  const statusDistribution = useMemo(
    () => [
      {
        name: 'Excelling',
        value: filtered.filter((r) => r.status === 'excelling').length,
        color: '#16A34A',
      },
      {
        name: 'On Track',
        value: filtered.filter((r) => r.status === 'on_track').length,
        color: 'var(--mavi-primary)',
      },
      {
        name: 'Needs Support',
        value: filtered.filter((r) => r.status === 'needs_support').length,
        color: '#DC2626',
      },
    ],
    [filtered]
  );

  const autoComputeGradeAndStatus = (assess: number, proj: number, att: number) => {
    const weighted = assess * 0.45 + proj * 0.45 + att * 0.1;
    if (weighted >= 93) return { grade: 'A+', st: 'excelling' as PerformanceStatus };
    if (weighted >= 88) return { grade: 'A', st: 'excelling' as PerformanceStatus };
    if (weighted >= 82) return { grade: 'B+', st: 'on_track' as PerformanceStatus };
    if (weighted >= 75) return { grade: 'B', st: 'on_track' as PerformanceStatus };
    if (weighted >= 65) return { grade: 'C+', st: 'needs_support' as PerformanceStatus };
    return { grade: 'C', st: 'needs_support' as PerformanceStatus };
  };

  const openCreate = () => {
    setEditingId(undefined);
    setStudentName('');
    setStudentCode(`STU-${String(performanceRecords.length + 201)}`);
    setCohort('Cohort Alpha');
    setSubject('');
    setTerm('Fall 2026');
    setAttendanceRate(92);
    setAssessmentScore(85);
    setProjectScore(88);
    setOverallGrade('B+');
    setStatus('on_track');
    setRemarks('');
    setShowForm(true);
  };

  const openEdit = (rec: StudentPerformance) => {
    setEditingId(rec.id);
    setStudentName(rec.studentName);
    setStudentCode(rec.studentCode);
    setCohort(rec.cohort);
    setSubject(rec.subject);
    setTerm(rec.term);
    setAttendanceRate(rec.attendanceRate);
    setAssessmentScore(rec.assessmentScore);
    setProjectScore(rec.projectScore);
    setOverallGrade(rec.overallGrade);
    setStatus(rec.status);
    setRemarks(rec.remarks);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePerformanceRecord({
      id: editingId,
      studentName,
      studentCode,
      cohort,
      subject,
      term,
      attendanceRate,
      assessmentScore,
      projectScore,
      overallGrade,
      status,
      remarks,
    });
    setShowForm(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-student-performance-${todayIsoDate()}.csv`,
      ['Code', 'Student', 'Cohort', 'Subject', 'Term', 'Attendance %', 'Assessment %', 'Project %', 'Grade', 'Status', 'Remarks'],
      filtered.map((r) => [
        r.studentCode,
        r.studentName,
        r.cohort,
        r.subject,
        r.term,
        r.attendanceRate,
        r.assessmentScore,
        r.projectScore,
        r.overallGrade,
        r.status,
        r.remarks,
      ])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Student Performance Analytics Report',
      subtitle: `Cohort Filter: ${cohortFilter} · Records: ${filtered.length}`,
      filename: `mavi-student-performance-${todayIsoDate()}.pdf`,
      landscape: true,
      summaryItems: [
        { label: 'Evaluated Students', value: String(metrics.count) },
        { label: 'Avg Assessment', value: `${metrics.avgAssessment}%` },
        { label: 'Avg Project', value: `${metrics.avgProject}%` },
        { label: 'Avg Attendance', value: `${metrics.avgAttendance}%` },
      ],
      headers: ['Code', 'Student', 'Cohort', 'Subject', 'Att %', 'Assess %', 'Project %', 'Grade', 'Status'],
      rows: filtered.map((r) => [
        r.studentCode,
        r.studentName,
        r.cohort,
        r.subject,
        `${r.attendanceRate}%`,
        `${r.assessmentScore}%`,
        `${r.projectScore}%`,
        r.overallGrade,
        r.status.replace('_', ' '),
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Student Performance Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Interactive cohort analytics combining attendance, assessments, and project scores
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Evaluation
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

      {/* Add/Edit Evaluation Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">
              {editingId ? 'Edit Performance Record' : 'Record Student Evaluation'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Student Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Student Code
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Cohort
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={cohort}
                onChange={(e) => setCohort(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Assessment Score (0-100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={assessmentScore}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAssessmentScore(v);
                  const res = autoComputeGradeAndStatus(v, projectScore, attendanceRate);
                  setOverallGrade(res.grade);
                  setStatus(res.st);
                }}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project Score (0-100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={projectScore}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setProjectScore(v);
                  const res = autoComputeGradeAndStatus(assessmentScore, v, attendanceRate);
                  setOverallGrade(res.grade);
                  setStatus(res.st);
                }}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Attendance Rate (0-100%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={attendanceRate}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAttendanceRate(v);
                  const res = autoComputeGradeAndStatus(assessmentScore, projectScore, v);
                  setOverallGrade(res.grade);
                  setStatus(res.st);
                }}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Grade & Status
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={overallGrade}
                  onChange={(e) => setOverallGrade(e.target.value)}
                  className="w-20 h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PerformanceStatus)}
                  className="flex-1 h-10 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="excelling">Excelling</option>
                  <option value="on_track">On Track</option>
                  <option value="needs_support">Needs Support</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Term
              </label>
              <input
                type="text"
                maxLength={40}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Instructor Remarks
              </label>
              <input
                type="text"
                maxLength={400}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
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
              Save Evaluation
            </button>
          </div>
        </form>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Filtered Students</p>
          <p className="text-2xl font-display font-bold tabular-nums mt-1">{metrics.count}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Assessment</p>
          <p className="text-2xl font-display font-bold tabular-nums mt-1">{metrics.avgAssessment}%</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Project Score</p>
          <p className="text-2xl font-display font-bold tabular-nums mt-1">{metrics.avgProject}%</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Attendance</p>
          <p className="text-2xl font-display font-bold tabular-nums mt-1">{metrics.avgAttendance}%</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by student name, code, or subject..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All Cohorts</option>
            {cohorts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PerformanceStatus)}
            className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="excelling">Excelling</option>
            <option value="on_track">On Track</option>
            <option value="needs_support">Needs Support</option>
          </select>
        </div>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-display font-semibold">
            Score Comparison by Student
          </h2>
          <div className="h-72 w-full">
            {barChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No matching records to chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                  <Bar dataKey="Project" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Attendance" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-display font-semibold">Standing Distribution</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {statusDistribution
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">{item.name}</span>
                <span className="font-mono tabular-nums font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Student Performance Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Cohort & Subject</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Assessment</th>
                <th className="py-3 px-4 text-right">Project</th>
                <th className="py-3 px-4 text-right">Grade</th>
                <th className="py-3 px-4">Standing</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.map((r) => {
                const canEdit = isManager || r.recordedBy === user?.uid;
                return (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{r.studentName}</p>
                      <p className="text-xs font-mono text-slate-500">{r.studentCode}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-900 dark:text-slate-100">{r.subject}</p>
                      <p className="text-xs text-slate-500">{r.cohort} · {r.term}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{r.attendanceRate}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{r.assessmentScore}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{r.projectScore}%</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-brand">
                      {r.overallGrade}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${
                          r.status === 'excelling'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : r.status === 'on_track'
                            ? 'text-brand'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {r.status === 'excelling' ? (
                          <Star className="w-3.5 h-3.5" />
                        ) : r.status === 'on_track' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {r.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canEdit && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            aria-label={`Edit ${r.studentName}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePerformanceRecord(r.id)}
                            aria-label={`Delete ${r.studentName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
