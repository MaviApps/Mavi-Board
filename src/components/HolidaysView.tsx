import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { todayIsoDate } from '../lib/validation';
import { Holiday, HolidayAudience, HolidayCategory } from '../types/workspace';

export function HolidaysView() {
  const { isManager, holidays, saveHoliday, deleteHoliday } = useWorkspace();

  const [categoryFilter, setCategoryFilter] = useState<'all' | HolidayCategory>('all');
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIsoDate());
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [category, setCategory] = useState<HolidayCategory>('public');
  const [appliesTo, setAppliesTo] = useState<HolidayAudience>('all');
  const [notes, setNotes] = useState('');

  const sorted = useMemo(() => {
    return [...holidays]
      .filter((h) => (categoryFilter === 'all' ? true : h.category === categoryFilter))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [holidays, categoryFilter]);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle('');
    setDate(todayIsoDate());
    setEndDate(todayIsoDate());
    setCategory('public');
    setAppliesTo('all');
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (h: Holiday) => {
    setEditingId(h.id);
    setTitle(h.title);
    setDate(h.date);
    setEndDate(h.endDate);
    setCategory(h.category);
    setAppliesTo(h.appliesTo);
    setNotes(h.notes);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isManager) return;
    await saveHoliday({ id: editingId, title, date, endDate, category, appliesTo, notes });
    setShowForm(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-holidays-${todayIsoDate()}.csv`,
      ['Holiday Title', 'Start Date', 'End Date', 'Category', 'Applies To', 'Notes'],
      sorted.map((h) => [h.title, h.date, h.endDate, h.category, h.appliesTo, h.notes])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Official Holidays & Recess Calendar',
      subtitle: `Scheduled Holidays: ${sorted.length}`,
      filename: `mavi-holidays-${todayIsoDate()}.pdf`,
      headers: ['Title', 'Start Date', 'End Date', 'Category', 'Audience', 'Notes'],
      rows: sorted.map((h) => [h.title, h.date, h.endDate, h.category, h.appliesTo, h.notes || '—']),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Holiday & Recess Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Official academic breaks, public holidays, and company closures governed by management
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isManager ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Holiday
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-lg">
              <Lock className="w-3.5 h-3.5" />
              Manager Edit Only
            </span>
          )}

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

      {showForm && isManager && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">
              {editingId ? 'Update Holiday' : 'Schedule New Holiday'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Holiday Title
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Spring Academic Break"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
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
                min={date}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HolidayCategory)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="public">Public</option>
                <option value="academic">Academic</option>
                <option value="company">Company</option>
                <option value="regional">Regional</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Applies To
              </label>
              <select
                value={appliesTo}
                onChange={(e) => setAppliesTo(e.target.value as HolidayAudience)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="all">Everyone (Students & Staff)</option>
                <option value="students">Students Only</option>
                <option value="staff">Staff Only</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Notes
              </label>
              <input
                type="text"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Campus closure details or remote support hours..."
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
              {editingId ? 'Save Holiday' : 'Publish Holiday'}
            </button>
          </div>
        </form>
      )}

      {/* Filter */}
      <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-lg w-fit overflow-x-auto max-w-full">
        {(['all', 'public', 'academic', 'company', 'regional'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
              categoryFilter === cat
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Holidays List */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {sorted.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No holidays scheduled in this category.
          </div>
        ) : (
          sorted.map((h) => (
            <div
              key={h.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 text-brand flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                    {h.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {h.date}
                      {h.endDate !== h.date ? ` → ${h.endDate}` : ''}
                    </span>{' '}
                    · {h.category} · Applies to {h.appliesTo}
                  </p>
                  {h.notes && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{h.notes}</p>
                  )}
                </div>
              </div>

              {isManager && (
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => openEdit(h)}
                    aria-label={`Edit ${h.title}`}
                    className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHoliday(h.id)}
                    aria-label={`Delete ${h.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
