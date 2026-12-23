import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { Application } from '../models/Application.js';
import { User } from '../models/User.js';

export const DEMO_EMAIL = 'demo@applytrack.dev';
export const DEMO_PASSWORD = 'Password123!';

function daysFromNow(days, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function buildSampleApplications(userId) {
  return [
    {
      user: userId,
      company: 'Stripe',
      role: 'Full-Stack Engineer, Dashboard',
      location: 'Bengaluru, India',
      workMode: 'Hybrid',
      source: 'Referral',
      jobUrl: 'https://stripe.com/jobs',
      salaryMin: 130000,
      salaryMax: 165000,
      currency: 'USD',
      status: 'Interview',
      priority: 'High',
      appliedDate: daysFromNow(-12),
      followUpDate: daysFromNow(2),
      contactName: 'Priya Nair',
      contactEmail: 'priya.nair@example.com',
      notes: 'Referred by former colleague. Strong focus on React performance, API ergonomics, and reliability.',
      tags: ['Fintech', 'React', 'Node.js'],
      interviews: [
        {
          title: 'Recruiter Intro',
          type: 'Recruiter Screen',
          scheduledAt: daysFromNow(-8, 11),
          interviewer: 'Priya Nair',
          outcome: 'Passed',
          notes: 'Covered role scope, hybrid policy, and timeline.',
        },
        {
          title: 'Frontend Architecture Pairing',
          type: 'Technical',
          scheduledAt: daysFromNow(3, 15),
          interviewer: 'Arjun Mehta',
          meetingLink: 'https://meet.example.com/stripe-tech',
          outcome: 'Pending',
          notes: 'Review accessible forms, pagination, and state normalization.',
        },
      ],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-12), note: 'Submitted with referral' },
        { from: 'Applied', to: 'Screening', changedAt: daysFromNow(-8), note: 'Recruiter scheduled intro' },
        { from: 'Screening', to: 'Interview', changedAt: daysFromNow(-6), note: 'Advanced to technical round' },
      ],
    },
    {
      user: userId,
      company: 'Linear',
      role: 'Product Engineer',
      location: 'Remote (Global)',
      workMode: 'Remote',
      source: 'Company Site',
      jobUrl: 'https://linear.app/careers',
      salaryMin: 145000,
      salaryMax: 175000,
      currency: 'USD',
      status: 'Screening',
      priority: 'High',
      appliedDate: daysFromNow(-6),
      followUpDate: daysFromNow(1),
      contactName: 'Daniel Park',
      contactEmail: 'daniel@example.com',
      notes: 'Appreciated my portfolio demo. Follow up with concise architecture write-up.',
      tags: ['SaaS', 'TypeScript', 'Product'],
      interviews: [
        {
          title: 'Hiring Manager Chat',
          type: 'Hiring Manager',
          scheduledAt: daysFromNow(4, 18),
          interviewer: 'Daniel Park',
          outcome: 'Pending',
          notes: 'Discuss end-to-end ownership and sync engine tradeoffs.',
        },
      ],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-6), note: 'Applied directly' },
        { from: 'Applied', to: 'Screening', changedAt: daysFromNow(-3), note: 'Received HM call invite' },
      ],
    },
    {
      user: userId,
      company: 'Vercel',
      role: 'Software Engineer, Platform API',
      location: 'Remote',
      workMode: 'Remote',
      source: 'LinkedIn',
      jobUrl: 'https://vercel.com/careers',
      salaryMin: 135000,
      salaryMax: 170000,
      currency: 'USD',
      status: 'Offer',
      priority: 'High',
      appliedDate: daysFromNow(-24),
      followUpDate: daysFromNow(5),
      contactName: 'Maya Chen',
      contactEmail: 'maya.chen@example.com',
      notes: 'Offer received! Review equity vesting schedule and start date flexibility before responding.',
      tags: ['DX', 'APIs', 'Cloud'],
      interviews: [
        {
          title: 'Recruiter Screen',
          type: 'Recruiter Screen',
          scheduledAt: daysFromNow(-21, 16),
          interviewer: 'Maya Chen',
          outcome: 'Passed',
        },
        {
          title: 'API Design Deep Dive',
          type: 'System Design',
          scheduledAt: daysFromNow(-14, 14),
          interviewer: 'Leo Brooks',
          outcome: 'Passed',
          notes: 'Designed rate-limited webhook delivery system.',
        },
        {
          title: 'Final Culture & Values',
          type: 'Final Round',
          scheduledAt: daysFromNow(-9, 12),
          interviewer: 'Sara Patel',
          outcome: 'Passed',
        },
      ],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-24), note: 'Submitted online' },
        { from: 'Applied', to: 'Screening', changedAt: daysFromNow(-21), note: 'Intro scheduled' },
        { from: 'Screening', to: 'Interview', changedAt: daysFromNow(-17), note: 'Passed screen' },
        { from: 'Interview', to: 'Offer', changedAt: daysFromNow(-4), note: 'Written offer received' },
      ],
    },
    {
      user: userId,
      company: 'Postman',
      role: 'Senior MERN Engineer',
      location: 'Bengaluru, India',
      workMode: 'Hybrid',
      source: 'LinkedIn',
      salaryMin: 3200000,
      salaryMax: 4200000,
      currency: 'INR',
      status: 'Interview',
      priority: 'High',
      appliedDate: daysFromNow(-10),
      followUpDate: daysFromNow(0),
      contactName: 'Rohan Kulkarni',
      contactEmail: 'rohan@example.com',
      notes: 'Prepare MongoDB indexing and aggregation pipeline examples.',
      tags: ['MERN', 'Developer Tools', 'MongoDB'],
      interviews: [
        {
          title: 'Node & MongoDB Technical',
          type: 'Technical',
          scheduledAt: daysFromNow(2, 11),
          interviewer: 'Kavya Rao',
          outcome: 'Pending',
        },
      ],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-10), note: 'Applied via LinkedIn' },
        { from: 'Applied', to: 'Interview', changedAt: daysFromNow(-5), note: 'Fast-tracked to technical round' },
      ],
    },
    {
      user: userId,
      company: 'Atlassian',
      role: 'Full-Stack Software Engineer',
      location: 'Bengaluru, India',
      workMode: 'Remote',
      source: 'Company Site',
      salaryMin: 2800000,
      salaryMax: 3800000,
      currency: 'INR',
      status: 'Applied',
      priority: 'Medium',
      appliedDate: daysFromNow(-2),
      followUpDate: daysFromNow(6),
      notes: 'Submitted tailored resume highlighting Jira-like workflow apps.',
      tags: ['Collaboration', 'React', 'Scale'],
      statusHistory: [{ from: null, to: 'Applied', changedAt: daysFromNow(-2), note: 'Applied on portal' }],
    },
    {
      user: userId,
      company: 'Razorpay',
      role: 'Backend Engineer (Node.js)',
      location: 'Bengaluru, India',
      workMode: 'Onsite',
      source: 'Recruiter',
      salaryMin: 2400000,
      salaryMax: 3200000,
      currency: 'INR',
      status: 'Applied',
      priority: 'Medium',
      appliedDate: daysFromNow(-1),
      followUpDate: daysFromNow(7),
      contactName: 'Neha Verma',
      notes: 'Recruiter reached out regarding payments reconciliation team.',
      tags: ['Fintech', 'Node.js', 'Express'],
      statusHistory: [{ from: null, to: 'Applied', changedAt: daysFromNow(-1), note: 'Sent resume to recruiter' }],
    },
    {
      user: userId,
      company: 'Notion',
      role: 'Software Engineer, Core UI',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      source: 'Wellfound',
      salaryMin: 150000,
      salaryMax: 185000,
      currency: 'USD',
      status: 'Saved',
      priority: 'Medium',
      followUpDate: daysFromNow(4),
      notes: 'Polish portfolio case study before submitting.',
      tags: ['Productivity', 'React', 'UX'],
      statusHistory: [{ from: null, to: 'Saved', changedAt: daysFromNow(-1), note: 'Bookmarked to apply' }],
    },
    {
      user: userId,
      company: 'Shopify',
      role: 'Full-Stack Developer',
      location: 'Remote',
      workMode: 'Remote',
      source: 'LinkedIn',
      salaryMin: 120000,
      salaryMax: 150000,
      currency: 'USD',
      status: 'Rejected',
      priority: 'Medium',
      appliedDate: daysFromNow(-30),
      notes: 'Received polite rejection after initial resume review. Reapply in 6 months.',
      tags: ['E-commerce', 'Remote'],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-30), note: 'Submitted application' },
        { from: 'Applied', to: 'Rejected', changedAt: daysFromNow(-20), note: 'Not moving forward' },
      ],
    },
    {
      user: userId,
      company: 'Figma',
      role: 'Web Platform Engineer',
      location: 'Remote',
      workMode: 'Remote',
      source: 'Referral',
      salaryMin: 155000,
      salaryMax: 190000,
      currency: 'USD',
      status: 'Screening',
      priority: 'High',
      appliedDate: daysFromNow(-15),
      followUpDate: daysFromNow(3),
      notes: 'Completed short take-home exercise on canvas keyboard shortcuts.',
      tags: ['Design Tools', 'Frontend'],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-15), note: 'Submitted via referral' },
        { from: 'Applied', to: 'Screening', changedAt: daysFromNow(-9), note: 'Take-home assigned' },
      ],
    },
    {
      user: userId,
      company: 'Datadog',
      role: 'Software Engineer, Dashboards',
      location: 'New York, NY',
      workMode: 'Hybrid',
      source: 'Indeed',
      salaryMin: 140000,
      salaryMax: 170000,
      currency: 'USD',
      status: 'Applied',
      priority: 'Low',
      appliedDate: daysFromNow(-18),
      followUpDate: daysFromNow(-1),
      notes: 'Overdue follow-up — send brief check-in note to hiring team.',
      tags: ['Observability', 'Charts'],
      statusHistory: [{ from: null, to: 'Applied', changedAt: daysFromNow(-18), note: 'Applied via Indeed' }],
    },
    {
      user: userId,
      company: 'Supabase',
      role: 'Frontend Engineer, Studio',
      location: 'Remote',
      workMode: 'Remote',
      source: 'Company Site',
      salaryMin: 125000,
      salaryMax: 155000,
      currency: 'USD',
      status: 'Saved',
      priority: 'High',
      followUpDate: daysFromNow(2),
      notes: 'Highlight open-source contributions and database tooling experience.',
      tags: ['Open Source', 'Developer Tools'],
      statusHistory: [{ from: null, to: 'Saved', changedAt: daysFromNow(-2), note: 'Saved for this week' }],
    },
    {
      user: userId,
      company: 'Zomato',
      role: 'SDE II — Full Stack',
      location: 'Gurugram, India',
      workMode: 'Onsite',
      source: 'Recruiter',
      salaryMin: 2600000,
      salaryMax: 3500000,
      currency: 'INR',
      status: 'Withdrawn',
      priority: 'Low',
      appliedDate: daysFromNow(-26),
      notes: 'Withdrew due to onsite relocation requirement.',
      tags: ['Consumer', 'MERN'],
      statusHistory: [
        { from: null, to: 'Applied', changedAt: daysFromNow(-26), note: 'Applied via recruiter' },
        { from: 'Applied', to: 'Withdrawn', changedAt: daysFromNow(-14), note: 'Relocation mismatch' },
      ],
    },
  ];
}

export async function seedDemoData({ reset = false } = {}) {
  let user = await User.findOne({ email: DEMO_EMAIL });

  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    user = await User.create({
      name: 'Demo Candidate',
      email: DEMO_EMAIL,
      passwordHash,
      targetRole: 'Full-Stack Engineer (MERN)',
      weeklyGoal: 5,
    });
  }

  const existingCount = await Application.countDocuments({ user: user._id });

  if (reset && existingCount > 0) {
    await Application.deleteMany({ user: user._id });
  }

  if (reset || existingCount === 0) {
    const samples = buildSampleApplications(user._id);
    await Application.insertMany(samples);
  }

  const finalCount = await Application.countDocuments({ user: user._id });
  return { email: DEMO_EMAIL, password: DEMO_PASSWORD, applicationsCount: finalCount };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const shouldReset = process.argv.includes('--reset');
  connectDatabase({ uri: env.MONGODB_URI, useInMemory: false })
    .then(async () => {
      const result = await seedDemoData({ reset: shouldReset });
      console.log(
        `Seeded ${result.applicationsCount} applications for ${result.email} (password: ${result.password})`,
      );
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Seed failed:', error.message);
      await disconnectDatabase();
      process.exit(1);
    });
}
