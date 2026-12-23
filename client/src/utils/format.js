const CURRENCY_SYMBOLS = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
};

export function formatSalaryValue(amount, currency = 'USD') {
  if (amount === null || amount === undefined || amount === '') return '';
  const num = Number(amount);
  if (!Number.isFinite(num)) return '';
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;

  if (currency === 'INR' && num >= 100000) {
    const lakhs = num / 100000;
    return `${symbol}${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1)}L`;
  }
  if (num >= 1000) {
    const k = num / 1000;
    return `${symbol}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `${symbol}${num.toLocaleString()}`;
}

export function formatSalaryRange(min, max, currency = 'USD') {
  const hasMin = min !== null && min !== undefined && min !== '';
  const hasMax = max !== null && max !== undefined && max !== '';
  if (!hasMin && !hasMax) return '—';
  if (hasMin && hasMax) {
    return `${formatSalaryValue(min, currency)} – ${formatSalaryValue(max, currency)}`;
  }
  if (hasMin) return `From ${formatSalaryValue(min, currency)}`;
  return `Up to ${formatSalaryValue(max, currency)}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function toDateTimeInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getFollowUpMeta(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `${Math.abs(diffDays)}d overdue`, tone: 'overdue' };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'today' };
  }
  if (diffDays === 1) {
    return { label: 'Tomorrow', tone: 'soon' };
  }
  return { label: `In ${diffDays}d`, tone: diffDays <= 3 ? 'soon' : 'normal' };
}

export function safeExternalUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function validateApplicationForm(form) {
  const errors = {};
  if (!form.company?.trim()) errors.company = 'Company name is required';
  if (!form.role?.trim()) errors.role = 'Job title is required';

  if (form.jobUrl?.trim() && !safeExternalUrl(form.jobUrl.trim())) {
    errors.jobUrl = 'Enter a valid http:// or https:// URL';
  }
  if (form.contactEmail?.trim() && !/^\S+@\S+\.\S+$/.test(form.contactEmail.trim())) {
    errors.contactEmail = 'Enter a valid email address';
  }

  const hasMin = form.salaryMin !== '' && form.salaryMin !== null && form.salaryMin !== undefined;
  const hasMax = form.salaryMax !== '' && form.salaryMax !== null && form.salaryMax !== undefined;
  const minVal = hasMin ? Number(form.salaryMin) : null;
  const maxVal = hasMax ? Number(form.salaryMax) : null;

  if (hasMin && (!Number.isFinite(minVal) || minVal < 0)) {
    errors.salaryMin = 'Minimum salary must be 0 or greater';
  }
  if (hasMax && (!Number.isFinite(maxVal) || maxVal < 0)) {
    errors.salaryMax = 'Maximum salary must be 0 or greater';
  }
  if (minVal !== null && maxVal !== null && Number.isFinite(minVal) && Number.isFinite(maxVal) && maxVal < minVal) {
    errors.salaryMax = 'Maximum salary must be ≥ minimum salary';
  }

  return errors;
}
