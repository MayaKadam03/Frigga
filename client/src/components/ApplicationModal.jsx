import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  PRIORITIES,
  SOURCES,
  WORK_MODES,
} from '../utils/constants.js';
import { toDateInputValue, validateApplicationForm } from '../utils/format.js';

function buildInitialState(initialData) {
  return {
    company: initialData?.company || '',
    role: initialData?.role || '',
    location: initialData?.location || '',
    workMode: initialData?.workMode || 'Remote',
    source: initialData?.source || 'LinkedIn',
    jobUrl: initialData?.jobUrl || '',
    salaryMin: initialData?.salaryMin ?? '',
    salaryMax: initialData?.salaryMax ?? '',
    currency: initialData?.currency || 'USD',
    status: initialData?.status || 'Saved',
    priority: initialData?.priority || 'Medium',
    appliedDate: toDateInputValue(initialData?.appliedDate),
    followUpDate: toDateInputValue(initialData?.followUpDate),
    contactName: initialData?.contactName || '',
    contactEmail: initialData?.contactEmail || '',
    tags: Array.isArray(initialData?.tags) ? initialData.tags.join(', ') : '',
    notes: initialData?.notes || '',
  };
}

export function ApplicationModal({ open, initialData = null, onClose, onSubmit }) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(initialData));
      setErrors({});
      setApiError('');
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateApplicationForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim(),
      workMode: form.workMode,
      source: form.source,
      jobUrl: form.jobUrl.trim(),
      salaryMin: form.salaryMin === '' ? null : Number(form.salaryMin),
      salaryMax: form.salaryMax === '' ? null : Number(form.salaryMax),
      currency: form.currency,
      status: form.status,
      priority: form.priority,
      appliedDate: form.appliedDate || null,
      followUpDate: form.followUpDate || null,
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (error) {
      setApiError(error.message || 'Unable to save application');
      if (Array.isArray(error.errors)) {
        const mapped = {};
        error.errors.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="app-modal-title" className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Application' : 'Add Job Application'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Update role details, compensation, or follow-up date.'
                : 'Capture the role details to track it in your pipeline.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5" noValidate>
          {apiError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {apiError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-company" className="mb-1 block text-xs font-medium text-slate-700">
                Company *
              </label>
              <input
                id="app-company"
                type="text"
                className={`input-field ${errors.company ? 'border-rose-400' : ''}`}
                placeholder="e.g. Stripe"
                value={form.company}
                onChange={handleChange('company')}
              />
              {errors.company && <p className="mt-1 text-xs text-rose-600">{errors.company}</p>}
            </div>

            <div>
              <label htmlFor="app-role" className="mb-1 block text-xs font-medium text-slate-700">
                Job Title *
              </label>
              <input
                id="app-role"
                type="text"
                className={`input-field ${errors.role ? 'border-rose-400' : ''}`}
                placeholder="e.g. Full-Stack Engineer"
                value={form.role}
                onChange={handleChange('role')}
              />
              {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role}</p>}
            </div>

            <div>
              <label htmlFor="app-status" className="mb-1 block text-xs font-medium text-slate-700">
                Status
              </label>
              <select id="app-status" className="input-field" value={form.status} onChange={handleChange('status')}>
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-priority" className="mb-1 block text-xs font-medium text-slate-700">
                Priority
              </label>
              <select id="app-priority" className="input-field" value={form.priority} onChange={handleChange('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-location" className="mb-1 block text-xs font-medium text-slate-700">
                Location
              </label>
              <input
                id="app-location"
                type="text"
                className="input-field"
                placeholder="e.g. Bengaluru, India"
                value={form.location}
                onChange={handleChange('location')}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="app-workMode" className="mb-1 block text-xs font-medium text-slate-700">
                  Work Mode
                </label>
                <select id="app-workMode" className="input-field" value={form.workMode} onChange={handleChange('workMode')}>
                  {WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="app-source" className="mb-1 block text-xs font-medium text-slate-700">
                  Source
                </label>
                <select id="app-source" className="input-field" value={form.source} onChange={handleChange('source')}>
                  {SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="app-salaryMin" className="mb-1 block text-xs font-medium text-slate-700">
                  Salary Min
                </label>
                <input
                  id="app-salaryMin"
                  type="number"
                  min="0"
                  className={`input-field ${errors.salaryMin ? 'border-rose-400' : ''}`}
                  placeholder="120000"
                  value={form.salaryMin}
                  onChange={handleChange('salaryMin')}
                />
                {errors.salaryMin && <p className="mt-1 text-xs text-rose-600">{errors.salaryMin}</p>}
              </div>
              <div>
                <label htmlFor="app-salaryMax" className="mb-1 block text-xs font-medium text-slate-700">
                  Salary Max
                </label>
                <input
                  id="app-salaryMax"
                  type="number"
                  min="0"
                  className={`input-field ${errors.salaryMax ? 'border-rose-400' : ''}`}
                  placeholder="150000"
                  value={form.salaryMax}
                  onChange={handleChange('salaryMax')}
                />
                {errors.salaryMax && <p className="mt-1 text-xs text-rose-600">{errors.salaryMax}</p>}
              </div>
              <div>
                <label htmlFor="app-currency" className="mb-1 block text-xs font-medium text-slate-700">
                  Currency
                </label>
                <select id="app-currency" className="input-field" value={form.currency} onChange={handleChange('currency')}>
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="app-appliedDate" className="mb-1 block text-xs font-medium text-slate-700">
                Applied Date
              </label>
              <input
                id="app-appliedDate"
                type="date"
                className="input-field"
                value={form.appliedDate}
                onChange={handleChange('appliedDate')}
              />
            </div>

            <div>
              <label htmlFor="app-followUpDate" className="mb-1 block text-xs font-medium text-slate-700">
                Follow-up Date
              </label>
              <input
                id="app-followUpDate"
                type="date"
                className="input-field"
                value={form.followUpDate}
                onChange={handleChange('followUpDate')}
              />
            </div>

            <div>
              <label htmlFor="app-contactName" className="mb-1 block text-xs font-medium text-slate-700">
                Contact Name
              </label>
              <input
                id="app-contactName"
                type="text"
                className="input-field"
                placeholder="Recruiter or hiring manager"
                value={form.contactName}
                onChange={handleChange('contactName')}
              />
            </div>

            <div>
              <label htmlFor="app-contactEmail" className="mb-1 block text-xs font-medium text-slate-700">
                Contact Email
              </label>
              <input
                id="app-contactEmail"
                type="email"
                className={`input-field ${errors.contactEmail ? 'border-rose-400' : ''}`}
                placeholder="name@company.com"
                value={form.contactEmail}
                onChange={handleChange('contactEmail')}
              />
              {errors.contactEmail && <p className="mt-1 text-xs text-rose-600">{errors.contactEmail}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-jobUrl" className="mb-1 block text-xs font-medium text-slate-700">
                Job Posting URL
              </label>
              <input
                id="app-jobUrl"
                type="url"
                className={`input-field ${errors.jobUrl ? 'border-rose-400' : ''}`}
                placeholder="https://company.com/careers/role"
                value={form.jobUrl}
                onChange={handleChange('jobUrl')}
              />
              {errors.jobUrl && <p className="mt-1 text-xs text-rose-600">{errors.jobUrl}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-tags" className="mb-1 block text-xs font-medium text-slate-700">
                Tags (comma-separated)
              </label>
              <input
                id="app-tags"
                type="text"
                className="input-field"
                placeholder="React, Node.js, Fintech"
                value={form.tags}
                onChange={handleChange('tags')}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="app-notes" className="mb-1 block text-xs font-medium text-slate-700">
                Notes
              </label>
              <textarea
                id="app-notes"
                rows={3}
                className="input-field resize-none"
                placeholder="Key requirements, referral context, or preparation notes..."
                value={form.notes}
                onChange={handleChange('notes')}
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
