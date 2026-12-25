import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  FolderKanban,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ApplicationStatus, JobApplication } from '../types';

const STATUS_TABS: Array<'All' | ApplicationStatus> = [
  'All',
  'Saved',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
];

function statusStyle(status: ApplicationStatus): string {
  switch (status) {
    case 'Applied':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    case 'Offer':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700';
    case 'Interview':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
    case 'Rejected':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
  }
}

export const ApplicationsPage: React.FC = () => {
  const { applications, addApplicationRecord, patchApplicationRecord, removeApplicationRecord, toast } = useApp();

  const [tab, setTab] = useState<'All' | ApplicationStatus>('All');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [modalOpen, setModalOpen] = useState(false);

  // Add application modal state
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [interviewDate, setInterviewDate] = useState('');
  const [externalURL, setExternalURL] = useState('');
  const [notes, setNotes] = useState('');

  // Editing notes state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftInterviewDate, setDraftInterviewDate] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: applications.length };
    STATUS_TABS.slice(1).forEach((s) => {
      map[s] = applications.filter((a) => a.status === s).length;
    });
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications
      .filter((a) => {
        if (tab !== 'All' && a.status !== tab) return false;
        if (q) {
          const hay = `${a.jobTitle} ${a.company} ${a.location || ''} ${a.notes || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        return sortOrder === 'newest' ? diff : -diff;
      });
  }, [applications, tab, search, sortOrder]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !company.trim()) return;
    await addApplicationRecord({
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      location: location.trim(),
      status,
      appliedDate: status === 'Saved' ? '' : appliedDate,
      interviewDate,
      externalURL: externalURL.trim(),
      notes: notes.trim(),
    });
    setJobTitle('');
    setCompany('');
    setLocation('');
    setExternalURL('');
    setInterviewDate('');
    setNotes('');
    setModalOpen(false);
  };

  const handleStatusChange = async (app: JobApplication, nextStatus: ApplicationStatus) => {
    const patch: Partial<JobApplication> = { status: nextStatus };
    if (nextStatus === 'Applied' && !app.appliedDate) {
      patch.appliedDate = new Date().toISOString().slice(0, 10);
    }
    await patchApplicationRecord(app.id, patch);
    toast(`Status updated to ${nextStatus}.`, 'success');
  };

  const startEdit = (app: JobApplication) => {
    setEditingId(app.id);
    setDraftNotes(app.notes || '');
    setDraftInterviewDate(app.interviewDate || '');
  };

  const saveEdit = async (appId: string) => {
    await patchApplicationRecord(appId, {
      notes: draftNotes,
      interviewDate: draftInterviewDate,
    });
    setEditingId(null);
    toast('Application details saved.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Track your applications, notes, and interview updates in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-10 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          Add Application
        </button>
      </div>

      {/* Tabs + Search Bar */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {STATUS_TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                tab === t
                  ? 'bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {t} ({counts[t] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, company, or notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          >
            <option value="newest">Newest updated</option>
            <option value="oldest">Oldest updated</option>
          </select>
        </div>
      </section>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-12 text-center">
          <FolderKanban className="w-10 h-10 mx-auto text-neutral-400 mb-3" />
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
            No applications in this view
          </h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Save roles from AI Job Finder or add an external application manually to track your pipeline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const isEditing = editingId === app.id;
            return (
              <article
                key={app.id}
                className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {app.company.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-neutral-950 dark:text-white">
                        {app.jobTitle}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {app.company}
                        {app.location ? ` · ${app.location}` : ''}
                        {app.appliedDate ? ` · Applied ${app.appliedDate}` : ''}
                      </p>
                      {app.interviewDate && !isEditing && (
                        <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Interview scheduled: {app.interviewDate}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${app.jobTitle}`}
                      value={app.status}
                      onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border focus:outline-none ${statusStyle(app.status)}`}
                    >
                      {STATUS_TABS.slice(1).map((s) => (
                        <option key={s} value={s} className="bg-white text-neutral-900">
                          {s}
                        </option>
                      ))}
                    </select>

                    {app.externalURL && (
                      <a
                        href={app.externalURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open external job link"
                        className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => removeApplicationRecord(app.id)}
                      aria-label="Delete application"
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                        Interview Date:
                      </label>
                      <input
                        type="date"
                        value={draftInterviewDate}
                        onChange={(e) => setDraftInterviewDate(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Add interview notes, referral contacts, or follow-up reminders..."
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-xs"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(app.id)}
                        className="px-4 py-1.5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate max-w-2xl">
                      {app.notes || 'No notes added yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => startEdit(app)}
                      className="text-xs font-semibold text-neutral-900 dark:text-white hover:underline whitespace-nowrap"
                    >
                      Edit notes / interview date
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Manual Add Application Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Add Application
              </h2>
              <button onClick={() => setModalOpen(false)} aria-label="Close modal" className="text-neutral-400 hover:text-neutral-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Job Title *"
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company *"
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location / Work mode"
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                >
                  {STATUS_TABS.slice(1).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-500 mb-1">Applied Date</label>
                  <input
                    type="date"
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-500 mb-1">Interview Date (optional)</label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                  />
                </div>
              </div>

              <input
                type="url"
                value={externalURL}
                onChange={(e) => setExternalURL(e.target.value)}
                placeholder="External job posting URL (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />

              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes, contacts, or preparation checklist..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold"
                >
                  Save Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
