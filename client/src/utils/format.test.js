import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSalaryRange,
  getFollowUpMeta,
  safeExternalUrl,
  validateApplicationForm,
} from './format.js';

describe('Client format and validation utilities', () => {
  it('formats salary ranges cleanly across currencies', () => {
    assert.equal(formatSalaryRange(null, null, 'USD'), '—');
    assert.equal(formatSalaryRange(120000, 150000, 'USD'), '$120k – $150k');
    assert.equal(formatSalaryRange(2400000, 3200000, 'INR'), '₹24L – ₹32L');
    assert.equal(formatSalaryRange(100000, null, 'EUR'), 'From €100k');
  });

  it('allows only http and https external URLs', () => {
    assert.equal(safeExternalUrl('https://stripe.com/jobs'), 'https://stripe.com/jobs');
    assert.equal(safeExternalUrl('javascript:alert(1)'), null);
    assert.equal(safeExternalUrl('not-a-url'), null);
  });

  it('validates application form fields accurately', () => {
    const errors = validateApplicationForm({
      company: '',
      role: '   ',
      jobUrl: 'ftp://example.com',
      contactEmail: 'invalid-email',
      salaryMin: '150',
      salaryMax: '100',
    });
    assert.ok(errors.company);
    assert.ok(errors.role);
    assert.ok(errors.jobUrl);
    assert.ok(errors.contactEmail);
    assert.ok(errors.salaryMax);

    const valid = validateApplicationForm({
      company: 'Acme',
      role: 'Developer',
      jobUrl: 'https://acme.example/jobs/1',
      contactEmail: 'hr@acme.example',
      salaryMin: '100000',
      salaryMax: '120000',
    });
    assert.deepEqual(valid, {});
  });

  it('computes follow-up metadata for overdue, today, and future dates', () => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);

    assert.equal(getFollowUpMeta(yesterday).tone, 'overdue');
    assert.equal(getFollowUpMeta(now).label, 'Due today');
    assert.equal(getFollowUpMeta(tomorrow).label, 'Tomorrow');
  });
});
