process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-with-sufficient-length';

import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Application } from '../src/models/Application.js';
import { User } from '../src/models/User.js';

const app = createApp();

async function createUserAndToken({ name, email, password = 'Password123!' }) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  assert.equal(res.status, 201);
  return { user: res.body.data.user, token: res.body.data.token };
}

describe('ApplyTrack API Integration Tests', () => {
  before(async () => {
    await connectDatabase({ useInMemory: true });
  });

  after(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await Application.deleteMany({});
    await User.deleteMany({});
  });

  it('GET /api/health returns healthy database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database.state, 'connected');
  });

  it('rejects malformed JSON bodies cleanly with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad-json"');
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('handles registration, duplicate email rejection, login, and profile update', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ADA@example.com',
      password: 'Password123!',
      targetRole: 'Staff Engineer',
      weeklyGoal: 6,
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.data.user.email, 'ada@example.com');
    assert.equal(reg.body.data.user.passwordHash, undefined);
    const token = reg.body.data.token;

    // Duplicate email (case-insensitive)
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Ada Two',
      email: 'ada@example.com',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);

    // Wrong password
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);

    // Valid login
    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'Password123!',
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.body.data.token);

    // Profile update
    const patch = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ weeklyGoal: 10 });
    assert.equal(patch.status, 200);
    assert.equal(patch.body.data.user.weeklyGoal, 10);
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/applications');
    assert.equal(res.status, 401);
  });

  it('validates application input and rejects inverted salary ranges and bad URLs', async () => {
    const { token } = await createUserAndToken({ name: 'Grace', email: 'grace@example.com' });

    const invalid = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: '',
        role: 'Backend Engineer',
        salaryMin: 150000,
        salaryMax: 100000,
        jobUrl: 'javascript:alert(1)',
      });
    assert.equal(invalid.status, 400);
    assert.ok(Array.isArray(invalid.body.errors));
    const fields = invalid.body.errors.map((e) => e.field);
    assert.ok(fields.includes('company'));
    assert.ok(fields.includes('salaryMax'));
    assert.ok(fields.includes('jobUrl'));
  });

  it('performs full CRUD, status history tracking, and interview round lifecycle', async () => {
    const { token } = await createUserAndToken({ name: 'Linus', email: 'linus@example.com' });

    // Create Saved application
    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Acme Corp',
        role: 'Full-Stack Developer',
        workMode: 'Remote',
        priority: 'High',
        salaryMin: 100000,
        salaryMax: 130000,
        status: 'Saved',
        tags: ['React', 'Node.js'],
      });
    assert.equal(created.status, 201);
    const appId = created.body.data.application.id;
    assert.equal(created.body.data.application.appliedDate, null);
    assert.equal(created.body.data.application.statusHistory.length, 1);

    // Move status Saved -> Applied (auto-sets appliedDate and appends history)
    const statusRes = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Applied', note: 'Submitted tailored resume' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.application.status, 'Applied');
    assert.ok(statusRes.body.data.application.appliedDate);
    assert.equal(statusRes.body.data.application.statusHistory.length, 2);

    // Update partial fields with inverted salary against existing min
    const badPatch = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ salaryMax: 80000 });
    assert.equal(badPatch.status, 400);

    // Add interview round
    const addInt = await request(app)
      .post(`/api/applications/${appId}/interviews`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Technical Pairing',
        type: 'Technical',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        interviewer: 'Jane Doe',
      });
    assert.equal(addInt.status, 201);
    assert.equal(addInt.body.data.application.interviews.length, 1);
    const interviewId = addInt.body.data.application.interviews[0].id;

    // Update interview outcome
    const patchInt = await request(app)
      .patch(`/api/applications/${appId}/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ outcome: 'Passed', notes: 'Great API discussion' });
    assert.equal(patchInt.status, 200);
    assert.equal(patchInt.body.data.application.interviews[0].outcome, 'Passed');

    // Delete interview round
    const delInt = await request(app)
      .delete(`/api/applications/${appId}/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delInt.status, 200);
    assert.equal(delInt.body.data.application.interviews.length, 0);

    // Delete application
    const delApp = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delApp.status, 200);

    // Confirm 404 after delete
    const missing = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(missing.status, 404);
  });

  it('enforces strict per-user data isolation and ObjectId validation', async () => {
    const userA = await createUserAndToken({ name: 'Alice', email: 'alice@example.com' });
    const userB = await createUserAndToken({ name: 'Bob', email: 'bob@example.com' });

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ company: 'PrivateCo', role: 'Engineer' });
    const appId = created.body.data.application.id;

    // Bob cannot read, update, or delete Alice's application
    const readRes = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(readRes.status, 404);

    const patchRes = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ company: 'HackedCo' });
    assert.equal(patchRes.status, 404);

    const delRes = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(delRes.status, 404);

    // Invalid ObjectId returns 400
    const badId = await request(app)
      .get('/api/applications/not-an-object-id')
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(badId.status, 400);
  });

  it('supports search, filtering, priority sorting, pagination, analytics, and safe CSV export', async () => {
    const { token } = await createUserAndToken({ name: 'Sam', email: 'sam@example.com' });

    const payloads = [
      { company: 'Alpha', role: 'Frontend Engineer', status: 'Interview', priority: 'High', source: 'Referral', workMode: 'Remote' },
      { company: 'Beta', role: 'Backend Engineer', status: 'Applied', priority: 'Low', source: 'LinkedIn', workMode: 'Hybrid' },
      { company: '=SUM(1,2)', role: 'Security Engineer', status: 'Offer', priority: 'Medium', source: 'Referral', workMode: 'Remote' },
    ];

    for (const payload of payloads) {
      const res = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      assert.equal(res.status, 201);
    }

    // Filter + regex special chars safely handled in search
    const searchSpecial = await request(app)
      .get('/api/applications?search=SUM(1,2)')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(searchSpecial.status, 200);
    assert.equal(searchSpecial.body.data.items.length, 1);

    // Sort by priority (High -> Medium -> Low)
    const sorted = await request(app)
      .get('/api/applications?sortBy=priority&sortOrder=desc&limit=2&page=1')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(sorted.status, 200);
    assert.equal(sorted.body.data.items.length, 2);
    assert.equal(sorted.body.data.items[0].priority, 'High');
    assert.equal(sorted.body.data.items[1].priority, 'Medium');
    assert.equal(sorted.body.data.pagination.total, 3);
    assert.equal(sorted.body.data.pagination.totalPages, 2);

    // Analytics aggregation
    const analytics = await request(app)
      .get('/api/applications/analytics/summary')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(analytics.status, 200);
    assert.equal(analytics.body.data.summary.totalApplications, 3);
    assert.equal(analytics.body.data.summary.offers, 1);
    assert.equal(analytics.body.data.summary.responseRate, 67);

    // CSV export escapes spreadsheet formula injection
    const csv = await request(app)
      .get('/api/applications/export/csv')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers['content-type'], /text\/csv/);
    assert.ok(csv.text.includes("'=SUM(1,2)"));
  });

  it('returns 404 for unknown API endpoints', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
