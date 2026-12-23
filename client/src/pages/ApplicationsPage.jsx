import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import {
  APPLICATION_STATUSES,
  PIPELINE_COLUMNS,
  PRIORITIES,
  WORK_MODES,
} from '../utils/constants.js';
import { formatDate, formatSalaryRange, getFollowUpMeta, safeExternalUrl } from '../utils/format.js';

export function ApplicationsPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('table');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const limit = viewMode === 'board' ? 100 : 12;
      const result = await api.applications.list({
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        workMode: workModeFilter,
        sortBy,
        sortOrder,
        page: viewMode === 'board' ? 1 : page,
        limit,
      });
      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, workModeFilter, sortBy, sortOrder, page, viewMode]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleSave = async (payload) => {
    if (editingApp?.id) {
      await api.applications.update(editingApp.id, payload);
      toast.success('Application updated');
    } else {
      await api.applications.create(payload);
      toast.success('Application created');
    }
    setEditingApp(null);
    loadApplications();
  };

  const handleStatusChange = async (appId, nextStatus) => {
    try {
      await api.applications.updateStatus(appId, nextStatus);
      toast.success(`Moved to ${nextStatus}`);
      loadApplications();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.applications.remove(deleteTarget.id);
      toast.success(`Deleted ${deleteTarget.company}`);
      setDeleteTarget(null);
      loadApplications();
    } catch (err) {
      toast.error(err.message || 'Failed to delete application');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await api.applications.exportCsv();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'applytrack-applications.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('Exported CSV file');
    } catch (err) {
      toast.error(err.message || 'Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setWorkModeFilter('All');
    setSortBy('updatedAt');
    setSortOrder('desc');
    setPage(1);
  };

  const hasFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    workModeFilter !== 'All';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Applications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {pagination.total} {pagination.total === 1 ? 'role' : 'roles'} matching your filters
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'board'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Pipeline
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || pagination.total === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingApp(null);
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Application
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input-field pl-9"
              placeholder="Search company, role, location, tag..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={workModeFilter}
            onChange={(e) => {
              setWorkModeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by work mode"
          >
            <option value="All">All Work Modes</option>
            {WORK_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
            aria-label="Sort applications"
          >
            <option value="updatedAt:desc">Recently Updated</option>
            <option value="appliedDate:desc">Applied Date (Newest)</option>
            <option value="followUpDate:asc">Follow-up (Soonest)</option>
            <option value="priority:desc">Priority (High to Low)</option>
            <option value="company:asc">Company (A–Z)</option>
            <option value="salaryMax:desc">Salary (Highest)</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Main content */}
      {loading ? (
        <LoadingSpinner label="Fetching applications..." />
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-medium text-rose-600">{error}</p>
          <button type="button" onClick={loadApplications} className="btn-secondary mt-4">
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={hasFilters ? 'No matching applications' : 'Your pipeline is empty'}
          description={
            hasFilters
              ? 'Try adjusting or clearing your search and filters.'
              : 'Add your first role to start tracking applications and interviews.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={resetFilters} className="btn-secondary">
                Clear Filters
              </button>
            ) : (
              <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                Add Application
              </button>
            )
          }
        />
      ) : viewMode === 'table' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Company &amp; Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Salary</th>
                  <th className="px-4 py-3.5">Applied</th>
                  <th className="px-4 py-3.5">Follow-up</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((app) => {
                  const followUpMeta =
                    !['Rejected', 'Withdrawn', 'Offer'].includes(app.status)
                      ? getFollowUpMeta(app.followUpDate)
                      : null;
                  const externalUrl = safeExternalUrl(app.jobUrl);

                  return (
                    <tr key={app.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/applications/${app.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {app.company}
                          </Link>
                          {externalUrl && (
                            <a
                              href={externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-400 hover:text-indigo-600"
                              title="Open job posting"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {app.role} · {app.workMode}
                          {app.location ? ` · ${app.location}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Change status for ${app.company}`}
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                        >
                          {APPLICATION_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={app.priority} />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(app.appliedDate)}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {followUpMeta ? (
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              followUpMeta.tone === 'overdue'
                                ? 'bg-rose-50 text-rose-700'
                                : followUpMeta.tone === 'today'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {followUpMeta.label}
                          </span>
                        ) : (
                          <span className="text-slate-400">{formatDate(app.followUpDate)}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingApp(app);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Edit application"
                            aria-label={`Edit ${app.company}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete application"
                            aria-label={`Delete ${app.company}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Pipeline board view */
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {PIPELINE_COLUMNS.map((column) => {
              const colItems = items.filter((item) => item.status === column);
              return (
                <div key={column} className="flex flex-col rounded-xl border border-slate-200/80 bg-slate-100/70 p-3">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <StatusBadge status={column} />
                    <span className="text-xs font-semibold text-slate-500">{colItems.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colItems.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                        No roles
                      </p>
                    ) : (
                      colItems.map((app) => (
                        <div key={app.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/applications/${app.id}`)}
                            className="w-full text-left"
                          >
                            <p className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600">
                              {app.company}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{app.role}</p>
                          </button>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <PriorityBadge priority={app.priority} />
                            <span className="text-[11px] text-slate-400">{app.workMode}</span>
                          </div>
                          <select
                            aria-label={`Move ${app.company}`}
                            value={app.status}
                            onChange={(e) => handleStatusChange(app.id, e.target.value)}
                            className="mt-2.5 w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600 focus:border-indigo-500 focus:outline-none"
                          >
                            {APPLICATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Closed stages (Rejected / Withdrawn) so no matching application is hidden on the board */}
          {items.some((item) => !PIPELINE_COLUMNS.includes(item.status)) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {['Rejected', 'Withdrawn'].map((column) => {
                const colItems = items.filter((item) => item.status === column);
                if (colItems.length === 0) return null;
                return (
                  <div key={column} className="rounded-xl border border-slate-200/80 bg-slate-100/50 p-3">
                    <div className="mb-3 flex items-center justify-between px-1">
                      <StatusBadge status={column} />
                      <span className="text-xs font-semibold text-slate-500">{colItems.length}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {colItems.map((app) => (
                        <div key={app.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/applications/${app.id}`)}
                            className="w-full text-left"
                          >
                            <p className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600">
                              {app.company}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{app.role}</p>
                          </button>
                          <select
                            aria-label={`Move ${app.company}`}
                            value={app.status}
                            onChange={(e) => handleStatusChange(app.id, e.target.value)}
                            className="mt-2.5 w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600 focus:border-indigo-500 focus:outline-none"
                          >
                            {APPLICATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ApplicationModal
        open={modalOpen}
        initialData={editingApp}
        onClose={() => {
          setModalOpen(false);
          setEditingApp(null);
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete application?"
        message={`This will permanently remove ${deleteTarget?.company} (${deleteTarget?.role}) and all associated interview rounds.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
