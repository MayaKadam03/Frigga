import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const SOURCES = [
  'LinkedIn',
  'Company Site',
  'Referral',
  'Indeed',
  'Wellfound',
  'Recruiter',
  'Other',
];
export const INTERVIEW_OUTCOMES = ['Pending', 'Passed', 'Failed', 'Cancelled'];
export const INTERVIEW_TYPES = [
  'Recruiter Screen',
  'Hiring Manager',
  'Technical',
  'System Design',
  'Behavioral',
  'Take-Home',
  'Final Round',
];

const interviewRoundSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Round title is required'],
      trim: true,
      maxlength: [100, 'Round title cannot exceed 100 characters'],
    },
    type: {
      type: String,
      enum: INTERVIEW_TYPES,
      default: 'Technical',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Interview date/time is required'],
    },
    interviewer: {
      type: String,
      trim: true,
      maxlength: [100, 'Interviewer name cannot exceed 100 characters'],
      default: '',
    },
    meetingLink: {
      type: String,
      trim: true,
      maxlength: [500, 'Meeting link cannot exceed 500 characters'],
      default: '',
    },
    outcome: {
      type: String,
      enum: INTERVIEW_OUTCOMES,
      default: 'Pending',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Interview notes cannot exceed 2000 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

const statusHistorySchema = new mongoose.Schema(
  {
    from: {
      type: String,
      enum: [...APPLICATION_STATUSES, null],
      default: null,
    },
    to: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'History note cannot exceed 300 characters'],
      default: '',
    },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    role: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [120, 'Job title cannot exceed 120 characters'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
      default: '',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'Remote',
    },
    source: {
      type: String,
      enum: SOURCES,
      default: 'LinkedIn',
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Job URL cannot exceed 500 characters'],
      default: '',
    },
    salaryMin: {
      type: Number,
      min: [0, 'Minimum salary cannot be negative'],
      default: null,
    },
    salaryMax: {
      type: Number,
      min: [0, 'Maximum salary cannot be negative'],
      default: null,
    },
    currency: {
      type: String,
      enum: ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'],
      default: 'USD',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Saved',
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      index: true,
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    followUpDate: {
      type: Date,
      default: null,
      index: true,
    },
    contactName: {
      type: String,
      trim: true,
      maxlength: [100, 'Contact name cannot exceed 100 characters'],
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [150, 'Contact email cannot exceed 150 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [5000, 'Notes cannot exceed 5000 characters'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    interviews: {
      type: [interviewRoundSchema],
      default: [],
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.user = ret.user?.toString?.() ?? ret.user;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ user: 1, appliedDate: -1 });
applicationSchema.index({ user: 1, followUpDate: 1 });
applicationSchema.index({ company: 'text', role: 'text', location: 'text', notes: 'text' });

export const Application = mongoose.model('Application', applicationSchema);
