export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const PIPELINE_COLUMNS = ['Saved', 'Applied', 'Screening', 'Interview', 'Offer'];

export const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const SOURCES = [
  'LinkedIn',
  'Company Site',
  'Referral',
  'Indeed',
  'Wellfound',
  'Recruiter',
  'Other',
];
export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'];

export const INTERVIEW_TYPES = [
  'Recruiter Screen',
  'Hiring Manager',
  'Technical',
  'System Design',
  'Behavioral',
  'Take-Home',
  'Final Round',
];

export const INTERVIEW_OUTCOMES = ['Pending', 'Passed', 'Failed', 'Cancelled'];

export const STATUS_STYLES = {
  Saved: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    chart: '#94a3b8',
  },
  Applied: {
    badge: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
    chart: '#3b82f6',
  },
  Screening: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
    chart: '#f59e0b',
  },
  Interview: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500',
    chart: '#6366f1',
  },
  Offer: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
    chart: '#10b981',
  },
  Rejected: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
    chart: '#f43f5e',
  },
  Withdrawn: {
    badge: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
    dot: 'bg-zinc-400',
    chart: '#a1a1aa',
  },
};

export const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 ring-rose-200',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  Low: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const OUTCOME_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Passed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const DEMO_CREDENTIALS = {
  email: 'demo@applytrack.dev',
  password: 'Password123!',
};
