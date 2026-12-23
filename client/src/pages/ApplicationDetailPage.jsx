import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  History,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  Video,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { OutcomeBadge, PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import {
  APPLICATION_STATUSES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_TYPES,
} from '../utils/constants.js';
import {
  formatDate,
  formatDateTime,
  formatSalaryRange,
  safeExternalUrl,
  toDateTimeInputValue,
} from '../utils/format.js';

const EMPTY_INTERVIEW = {
  title: '',
  type: 'Technical',
  scheduledAt: '',
  interviewer: '',
  meetingLink: '',
  outcome: 'Pending',
  notes: '',
};

export function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [interviewForm, setInterviewForm] = useState(EMPTY_INTERVIEW);
  const [editingInterviewId, setEditingInterviewId] = useState(null);
  const [interviewError, setInterviewError] = useState('');
  const [savingInterview, setSavingInterview] = useState(false);

  const loadApplication = useCallback(async () => {
    setError('');
    try {
      const data = await api.applications.get(id);
      setApp(data.application);
    } catch (err) {
      setError(err.message || 'Application not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const handleUpdate = async (payload) => {
    const data = await api.applications.update(id, payload);
    setApp(data.application);
    toast.success('Application updated');
  };

  const handleStatusChange = async (nextStatus) => {
    try {
      const data = await api.applications.updateStatus(id, nextStatus);
      setApp(data.application);
      toast.success(`Status updated to ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.applications.remove(id);
      toast.success('Application deleted');
      navigate('/applications');
    } catch (err) {
      toast.error(err.message || 'Failed to delete application');
      setDeleting(false);
    }
  };

  const openAddInterview = () => {
    setEditingInterviewId(null);
    setInterviewForm(EMPTY_INTERVIEW);
    setInterviewError('');
    setShowInterviewForm(true);
  };

  const openEditInterview = (round) => {
    setEditingInterviewId(round.id);
    setInterviewForm({
      title: round.title || '',
      type: round.type || 'Technical',
      scheduledAt: toDateTimeInputValue(round.scheduledAt),
      interviewer: round.interviewer || '',
      meetingLink: round.meetingLink || '',
      outcome: round.outcome || 'Pending',
      notes: round.notes || '',
    });
    setInterviewError('');
    setShowInterviewForm(true);
  };

  const handleSaveInterview = async (event) => {
    event.preventDefault();
    setInterviewError('');

    if (!interviewForm.title.trim()) {
      setInterviewError('Round title is required.');
      return;
    }
    if (!interviewForm.scheduledAt) {
      setInterviewError('Date and time are required.');
      return;
    }
    if (interviewForm.meetingLink.trim() && !safeExternalUrl(interviewForm.meetingLink.trim())) {
      setInterviewError('Meeting link must be a valid http:// or https:// URL.');
      return;
    }

    setSavingInterview(true);
    try {
      const payload = {
        ...interviewForm,
        title: interviewForm.title.trim(),
        scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
        interviewer: interviewForm.interviewer.trim(),
        meetingLink: interviewForm.meetingLink.trim(),
        notes: interviewForm.notes.trim(),
      };
      const data = editingInterviewId
        ? await api.applications.updateInterview(id, editingInterviewId, payload)
        : await api.applications.addInterview(id, payload);
      setApp(data.application);
      setShowInterviewForm(false);
      setEditingInterviewId(null);
      setInterviewForm(EMPTY_INTERVIEW);
      toast.success(editingInterviewId ? 'Interview updated' : 'Interview scheduled');
    } catch (err) {
      setInterviewError(err.message || 'Failed to save interview round.');
    } finally {
      setSavingInterview(false);
    }
  };

  const handleDeleteInterview = async (interviewId) => {
    try {
      const data = await api.applications.removeInterview(id, interviewId);
      setApp(data.application);
      toast.success('Interview round removed');
    } catch (err) {
      toast.error(err.message || 'Failed to remove interview round');
    }
  };

  if (loading) return <LoadingSpinner label="Loading application details..." />;

  if (error || !app) {
    return (
      <div className="card p-10 text-center">
        <p className="text-base font-semibold text-slate-900">Unable to load application</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <Link to="/applications" className="btn-secondary mt-5">
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Link>
      </div>
    );
  }

  const jobUrl = safeExternalUrl(app.jobUrl);
  const sortedHistory = [...(app.statusHistory || [])].reverse();
  const sortedInterviews = [...(app.interviews || [])].sort(
    (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt),
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Link>
      </div>

      {/* Hero header */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{app.company}</h1>
              <StatusBadge status={app.status} />
              <PriorityBadge priority={app.priority} />
            </div>
            <p className="mt-1 text-base text-slate-600">{app.role}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {app.workMode}
                {app.location ? ` · ${app.location}` : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Applied {formatDate(app.appliedDate)}
              </span>
              <span>Source: {app.source}</span>
              {jobUrl && (
                <a
                  href={jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Job Posting
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Change application status"
              value={app.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="input-field w-auto py-2 text-sm font-medium"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
              <Pencil className="h-4 w-4" />
              Edit
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>

        {/* Metadata strip */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Compensation</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Follow-up Date</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(app.followUpDate)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Primary Contact</p>
            {app.contactName || app.contactEmail ? (
              <div className="mt-1 space-y-0.5 text-sm">
                {app.contactName && (
                  <p className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    {app.contactName}
                  </p>
                )}
                {app.contactEmail && (
                  <p>
                    <a
                      href={`mailto:${app.contactEmail}`}
                      className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline"
                    >
                      <Mail className="h-3 w-3" />
                      {app.contactEmail}
                    </a>
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-400">None added</p>
            )}
          </div>
        </div>

        {app.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {app.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Two-column body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Interview rounds */}
          <div className="card p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">Interview Rounds</h2>
              </div>
              <button type="button" onClick={openAddInterview} className="btn-secondary px-3 py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Round
              </button>
            </div>

            {showInterviewForm && (
              <form
                onSubmit={handleSaveInterview}
                className="mt-4 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4"
              >
                {interviewError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{interviewError}</p>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Technical Screen"
                      value={interviewForm.title}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Type</label>
                    <select
                      className="input-field"
                      value={interviewForm.type}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, type: e.target.value }))}
                    >
                      {INTERVIEW_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={interviewForm.scheduledAt}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Outcome</label>
                    <select
                      className="input-field"
                      value={interviewForm.outcome}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, outcome: e.target.value }))}
                    >
                      {INTERVIEW_OUTCOMES.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Interviewer</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Name & role"
                      value={interviewForm.interviewer}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, interviewer: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Meeting Link</label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://meet..."
                      value={interviewForm.meetingLink}
                      onChange={(e) => setInterviewForm((p) => ({ ...p, meetingLink: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                  <textarea
                    rows={2}
                    className="input-field resize-none"
                    placeholder="Topics covered, feedback, or follow-up questions..."
                    value={interviewForm.notes}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowInterviewForm(false);
                      setEditingInterviewId(null);
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingInterview} className="btn-primary px-3 py-1.5 text-xs">
                    {savingInterview ? 'Saving...' : editingInterviewId ? 'Update Round' : 'Save Round'}
                  </button>
                </div>
              </form>
            )}

            {sortedInterviews.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No interview rounds scheduled yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {sortedInterviews.map((round) => {
                  const link = safeExternalUrl(round.meetingLink);
                  return (
                    <div
                      key={round.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">{round.title}</p>
                            <OutcomeBadge outcome={round.outcome} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {round.type} · {formatDateTime(round.scheduledAt)}
                            {round.interviewer ? ` · ${round.interviewer}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditInterview(round)}
                            className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                            aria-label={`Edit ${round.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteInterview(round.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${round.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {round.notes && <p className="mt-2 text-xs text-slate-600">{round.notes}</p>}
                      {link && (
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Join meeting link
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-slate-900">Notes</h2>
            {app.notes ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {app.notes}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-400">
                No notes recorded yet. Click Edit to capture preparation notes or feedback.
              </p>
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="card h-fit p-6">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Status History</h2>
          </div>
          <ol className="mt-5 space-y-4 border-l-2 border-slate-200 pl-4">
            {sortedHistory.map((entry, idx) => (
              <li key={`${entry.changedAt}-${idx}`} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500" />
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-900">
                  {entry.from ? (
                    <>
                      <span className="text-slate-500">{entry.from}</span>
                      <span className="text-slate-400">→</span>
                      <span>{entry.to}</span>
                    </>
                  ) : (
                    <span>Created as {entry.to}</span>
                  )}
                </div>
                {entry.note && <p className="mt-0.5 text-xs text-slate-500">{entry.note}</p>}
                <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(entry.changedAt)}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <ApplicationModal
        open={editOpen}
        initialData={app}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete application?"
        message={`This will permanently delete ${app.company} (${app.role}) and all interview records.`}
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
