import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportStaffDocumentToPdf, exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { todayIsoDate } from '../lib/validation';
import { DocumentCategory, DocumentStatus, StaffDocument } from '../types/workspace';

export function DocumentsView() {
  const { user, profile, isManager, documents, saveDocument, deleteDocument } = useWorkspace();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocumentCategory>('all');
  const [showEditor, setShowEditor] = useState(false);
  const [viewingDoc, setViewingDoc] = useState<StaffDocument | null>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('sop');
  const [department, setDepartment] = useState(profile?.department || 'Operations');
  const [version, setVersion] = useState('v1.0');
  const [status, setStatus] = useState<DocumentStatus>('published');
  const [content, setContent] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.authorName.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
      );
    });
  }, [documents, search, categoryFilter]);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle('');
    setCategory('sop');
    setDepartment(profile?.department || 'Operations');
    setVersion('v1.0');
    setStatus('published');
    setContent('');
    setShowEditor(true);
  };

  const openEdit = (docItem: StaffDocument) => {
    setEditingId(docItem.id);
    setTitle(docItem.title);
    setCategory(docItem.category);
    setDepartment(docItem.department);
    setVersion(docItem.version);
    setStatus(docItem.status);
    setContent(docItem.content);
    setShowEditor(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || !content.trim()) return;
    await saveDocument({
      id: editingId,
      title,
      category,
      department,
      content,
      version,
      status,
    });
    setShowEditor(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-staff-documents-${todayIsoDate()}.csv`,
      ['Title', 'Category', 'Department', 'Author', 'Version', 'Status', 'Content'],
      filtered.map((d) => [d.title, d.category, d.department, d.authorName, d.version, d.status, d.content])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: 'Staff Documents & Knowledge Repository',
      subtitle: `Total Documents: ${filtered.length}`,
      filename: `mavi-staff-documents-${todayIsoDate()}.pdf`,
      headers: ['Title', 'Category', 'Department', 'Author', 'Version', 'Status'],
      rows: filtered.map((d) => [d.title, d.category.replace('_', ' '), d.department, d.authorName, d.version, d.status]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Staff Documents & Knowledge Base
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create, version, and publish lesson plans, policies, SOPs, and staff memos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Document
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

      {/* Document Editor */}
      {showEditor && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">
              {editingId ? 'Edit Staff Document' : 'Create Staff Document'}
            </h2>
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Document Title
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Term 2 Lab Safety & Attendance Policy"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="sop">SOP</option>
                <option value="lesson_plan">Lesson Plan</option>
                <option value="policy">Policy</option>
                <option value="report">Report</option>
                <option value="assignment">Assignment</option>
                <option value="memo">Memo</option>
              </select>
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
                Version
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Publish Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Document Content
            </label>
            <textarea
              required
              rows={6}
              maxLength={10000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write full guidelines, syllabus notes, or operational procedures..."
              className="w-full p-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Create Document'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search document titles, authors, or keywords..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | DocumentCategory)}
          className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
        >
          <option value="all">All Categories</option>
          <option value="sop">SOP</option>
          <option value="lesson_plan">Lesson Plan</option>
          <option value="policy">Policy</option>
          <option value="report">Report</option>
          <option value="assignment">Assignment</option>
          <option value="memo">Memo</option>
        </select>
      </div>

      {/* Document Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No staff documents match your search. Create your first policy, SOP, or lesson plan above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((d) => {
            const canEdit = isManager || d.authorId === user?.uid;
            return (
              <article
                key={d.id}
                className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">
                      {d.category.replace('_', ' ')} · {d.department} · <span className="font-mono">{d.version}</span>
                    </span>
                    <span
                      className={`font-medium capitalize ${
                        d.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : d.status === 'draft'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {d.status}
                    </span>
                  </div>

                  <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white leading-snug">
                    {d.title}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {d.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Author: {d.authorName}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingDoc(d)}
                      aria-label={`Read ${d.title}`}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => exportStaffDocumentToPdf(d)}
                      aria-label={`Download ${d.title} as PDF`}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(d)}
                          aria-label={`Edit ${d.title}`}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDocument(d.id)}
                          aria-label={`Delete ${d.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Document Reader Modal */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50">
          <div className="w-full max-w-2xl max-h-[85vh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                  {viewingDoc.category.replace('_', ' ')} · {viewingDoc.department} · {viewingDoc.version}
                </p>
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
                  {viewingDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {viewingDoc.content}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Authored by {viewingDoc.authorName}
              </span>
              <button
                type="button"
                onClick={() => exportStaffDocumentToPdf(viewingDoc)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
