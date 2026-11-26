import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  FileSpreadsheet,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { todayIsoDate } from '../lib/validation';
import { SyllabusModule, SyllabusStatus } from '../types/workspace';

export function SyllabusView() {
  const {
    user,
    profile,
    isManager,
    syllabusModules,
    saveSyllabusModule,
    updateSyllabusUnits,
    deleteSyllabusModule,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SyllabusStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [instructorName, setInstructorName] = useState(profile?.displayName || '');
  const [department, setDepartment] = useState(profile?.department || 'Academic');
  const [term, setTerm] = useState('Fall 2026');
  const [totalUnits, setTotalUnits] = useState(10);
  const [completedUnits, setCompletedUnits] = useState(0);
  const [targetDate, setTargetDate] = useState(todayIsoDate());
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<SyllabusStatus>('in_progress');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabusModules.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.courseCode.toLowerCase().includes(q) ||
        m.courseTitle.toLowerCase().includes(q) ||
        m.moduleTitle.toLowerCase().includes(q) ||
        m.instructorName.toLowerCase().includes(q)
      );
    });
  }, [syllabusModules, search, statusFilter]);

  const overallCompletion = useMemo(() => {
    const sums = syllabusModules.reduce(
      (acc, m) => ({ done: acc.done + m.completedUnits, total: acc.total + m.totalUnits }),
      { done: 0, total: 0 }
    );
    return sums.total > 0 ? Math.round((sums.done / sums.total) * 100) : 0;
  }, [syllabusModules]);

  const openCreate = () => {
    setEditingId(undefined);
    setCourseCode('');
    setCourseTitle('');
    setModuleTitle('');
    setInstructorName(profile?.displayName || '');
    setDepartment(profile?.department || 'Academic');
    setTerm('Fall 2026');
    setTotalUnits(10);
    setCompletedUnits(0);
    setTargetDate(todayIsoDate());
    setDescription('');
    setStatus('planned');
    setShowForm(true);
  };

  const openEdit = (mod: SyllabusModule) => {
    setEditingId(mod.id);
    setCourseCode(mod.courseCode);
    setCourseTitle(mod.courseTitle);
    setModuleTitle(mod.moduleTitle);
    setInstructorName(mod.instructorName);
    setDepartment(mod.department);
    setTerm(mod.term);
    setTotalUnits(mod.totalUnits);
    setCompletedUnits(mod.completedUnits);
    setTargetDate(mod.targetDate);
    setDescription(mod.description);
    setStatus(mod.status);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSyllabusModule({
      id: editingId,
      courseCode,
      courseTitle,
      moduleTitle,
      instructorName,
      department,
      term,
      totalUnits,
      completedUnits,
      targetDate,
      description,
      status,
    });
    setShowForm(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-syllabus-${todayIsoDate()}.csv`,
      ['Code', 'Course', 'Module', 'Instructor', 'Department', 'Term', 'Completed Units', 'Total Units', 'Progress %', 'Target Date', 'Status'],
      filtered.map((m) => [
        m.courseCode,
        m.courseTitle,
        m.moduleTitle,
        m.instructorName,
        m.department,
        m.term,
        m.completedUnits,
        m.totalUnits,
        Math.round((m.completedUnits / m.totalUnits) * 100),
        m.targetDate,
        m.status,
      ])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Syllabus & Curriculum Progress Report',
      subtitle: `Overall Curriculum Completion: ${overallCompletion}%`,
      filename: `mavi-syllabus-${todayIsoDate()}.pdf`,
      landscape: true,
      headers: ['Code', 'Course', 'Module', 'Instructor', 'Units', 'Progress', 'Target Date', 'Status'],
      rows: filtered.map((m) => [
        m.courseCode,
        m.courseTitle,
        m.moduleTitle,
        m.instructorName,
        `${m.completedUnits} / ${m.totalUnits}`,
        `${Math.round((m.completedUnits / m.totalUnits) * 100)}%`,
        m.targetDate,
        m.status.replace('_', ' '),
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Syllabus & Curriculum Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Overall completion <span className="font-mono font-semibold tabular-nums">{overallCompletion}%</span> across {syllabusModules.length} {isManager ? 'workspace' : 'authored'} modules ·{' '}
            {isManager ? 'Admin Full Access' : 'Only admins can see everyone’s syllabus'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Module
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">
              {editingId ? 'Edit Syllabus Module' : 'Create Syllabus Module'}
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
                Course Code
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="MAV-101"
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Course Title
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Applied Data Science"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Term
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Module Title
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                placeholder="Regression & Predictive Evaluation"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Instructor
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Completed Units
              </label>
              <input
                type="number"
                min={0}
                max={totalUnits}
                value={completedUnits}
                onChange={(e) => setCompletedUnits(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Total Units
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={totalUnits}
                onChange={(e) => setTotalUnits(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target Completion Date
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SyllabusStatus)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Syllabus Outcomes & Topics
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              Save Module
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Tabs */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search course code, module, or instructor..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg w-fit">
          {(['all', 'planned', 'in_progress', 'completed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                statusFilter === s
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Modules List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No syllabus modules found. Click &quot;Add Module&quot; to structure your curriculum.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((m) => {
            const pct = Math.round((m.completedUnits / m.totalUnits) * 100);
            const canEdit = isManager || m.authorId === user?.uid;

            return (
              <div
                key={m.id}
                className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-brand">
                        {m.courseCode}
                      </span>{' '}
                      · {m.courseTitle} · {m.term}
                    </p>
                    <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white mt-1">
                      {m.moduleTitle}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-medium capitalize shrink-0 ${
                      m.status === 'completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : m.status === 'in_progress'
                        ? 'text-brand'
                        : 'text-slate-500'
                    }`}
                  >
                    {m.status.replace('_', ' ')}
                  </span>
                </div>

                {m.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {m.description}
                  </p>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Instructor: {m.instructorName} · Target <span className="font-mono">{m.targetDate}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {m.completedUnits}/{m.totalUnits} units ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{m.department}</span>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateSyllabusUnits(m, -1)}
                        disabled={m.completedUnits <= 0}
                        aria-label="Decrease completed units"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSyllabusUnits(m, 1)}
                        disabled={m.completedUnits >= m.totalUnits}
                        aria-label="Increase completed units"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        aria-label={`Edit ${m.moduleTitle}`}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSyllabusModule(m.id)}
                        aria-label={`Delete ${m.moduleTitle}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
