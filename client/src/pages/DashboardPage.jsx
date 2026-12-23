import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  Clock,
  Plus,
  TrendingUp,
  Video,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { STATUS_STYLES } from '../utils/constants.js';
import { formatDateTime, getFollowUpMeta } from '../utils/format.js';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setError('');
    try {
      const data = await api.applications.analytics();
      setAnalytics(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleCreate = async (payload) => {
    const result = await api.applications.create(payload);
    toast.success(`Added ${result.application.company} — ${result.application.role}`);
    loadAnalytics();
  };

  if (loading) {
    return <LoadingSpinner label="Loading your pipeline insights..." />;
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm font-medium text-rose-600">{error}</p>
        <button type="button" onClick={loadAnalytics} className="btn-secondary mt-4">
          Retry
        </button>
      </div>
    );
  }

  const {
    summary,
    statusBreakdown,
    sourceBreakdown,
    weeklyTrend,
    upcomingFollowUps,
    upcomingInterviews,
    recentApplications,
  } = analytics;

  const goalPercent = Math.min(
    100,
    summary.weeklyGoal > 0 ? Math.round((summary.appliedThisWeek / summary.weeklyGoal) * 100) : 0,
  );
  const maxSourceCount = Math.max(1, ...sourceBreakdown.map((item) => item.count));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tracking your progress toward <span className="font-medium text-slate-700">{user?.targetRole || 'your next role'}</span>.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/applications" className="btn-secondary">
            View Pipeline
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Application
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Applications"
          value={summary.totalApplications}
          subtitle={`${summary.totalApplied} submitted so far`}
          icon={Briefcase}
          tone="indigo"
        />
        <StatCard
          label="Active Pipeline"
          value={summary.activePipeline}
          subtitle={`${summary.interviewsActive} in active interviews`}
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          label="Response Rate"
          value={`${summary.responseRate}%`}
          subtitle={`${summary.interviewRate}% reached interview`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Offers Received"
          value={summary.offers}
          subtitle="Keep momentum going"
          icon={Award}
          tone="emerald"
        />
      </div>

      {/* Weekly goal bar */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Weekly Application Goal</h2>
            <p className="text-xs text-slate-500">
              {summary.appliedThisWeek} of {summary.weeklyGoal} applications submitted this week
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {goalPercent}% complete
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
            style={{ width: `${goalPercent}%` }}
          />
        </div>
      </div>

      {summary.totalApplications === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications tracked yet"
          description="Add your first job application to unlock pipeline analytics, follow-up reminders, and interview tracking."
          action={
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add First Application
            </button>
          }
        />
      ) : (
        <>
          {/* Charts row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Pipeline by Status</h2>
                  <p className="text-xs text-slate-500">Distribution of all tracked applications</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusBreakdown} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                      {statusBreakdown.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_STYLES[entry.status]?.chart || '#6366f1'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-900">Sources</h2>
              <p className="text-xs text-slate-500">Where opportunities are coming from</p>
              <div className="mt-5 space-y-3.5">
                {sourceBreakdown.map((item) => (
                  <div key={item.source}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.source}</span>
                      <span className="text-slate-500">{item.count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${(item.count / maxSourceCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming interviews + Follow-ups */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Upcoming Interviews</h2>
                </div>
                <span className="text-xs text-slate-400">{upcomingInterviews.length} scheduled</span>
              </div>
              {upcomingInterviews.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No upcoming pending interviews scheduled.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {upcomingInterviews.map((item) => (
                    <li key={item.interviewId}>
                      <button
                        type="button"
                        onClick={() => navigate(`/applications/${item.applicationId}`)}
                        className="flex w-full items-start justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {item.company} — {item.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.type}
                            {item.interviewer ? ` · ${item.interviewer}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                          {formatDateTime(item.scheduledAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-amber-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Follow-up Reminders</h2>
                </div>
                <span className="text-xs text-slate-400">Next 14 days</span>
              </div>
              {upcomingFollowUps.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  All caught up! No pending follow-ups.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {upcomingFollowUps.map((item) => {
                    const meta = getFollowUpMeta(item.followUpDate);
                    const toneClass =
                      meta?.tone === 'overdue'
                        ? 'bg-rose-50 text-rose-700'
                        : meta?.tone === 'today'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-700';
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => navigate(`/applications/${item.id}`)}
                          className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {item.company}
                            </p>
                            <p className="truncate text-xs text-slate-500">{item.role}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${toneClass}`}>
                            {meta?.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Weekly trend + Recent activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-900">Applications by Week</h2>
              <p className="text-xs text-slate-500">Recent 6-week submission pace</p>
              {weeklyTrend.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Submit applications to populate weekly trend.
                </p>
              ) : (
                <div className="mt-4 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={38} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
                <Link to="/applications" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                  See all
                </Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {recentApplications.map((app) => (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => navigate(`/applications/${app.id}`)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{app.company}</p>
                        <p className="truncate text-xs text-slate-500">
                          {app.role} · {app.workMode}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
