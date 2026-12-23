import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_TYPES,
  PRIORITIES,
  SOURCES,
  WORK_MODES,
} from '../models/Application.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalUrl = z
  .string()
  .trim()
  .max(500, 'URL cannot exceed 500 characters')
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http:// or https:// URL' },
  )
  .optional()
  .default('');

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine((val) => !val || /^\S+@\S+\.\S+$/.test(val), {
    message: 'Please provide a valid contact email',
  })
  .optional()
  .default('');

const optionalDate = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const date = val instanceof Date ? val : new Date(val);
    return date;
  })
  .refine((val) => val === undefined || val === null || !Number.isNaN(val.getTime()), {
    message: 'Invalid date value',
  });

const optionalSalary = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const num = Number(val);
    return Number.isNaN(num) ? NaN : num;
  })
  .refine((val) => val === undefined || val === null || (Number.isFinite(val) && val >= 0), {
    message: 'Salary must be a non-negative number',
  });

const tagsSchema = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    const list = Array.isArray(val) ? val : val.split(',');
    return [...new Set(list.map((t) => t.trim()).filter(Boolean))].slice(0, 10);
  })
  .refine((tags) => !tags || tags.every((t) => t.length <= 30), {
    message: 'Each tag must be 30 characters or fewer',
  });

export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid application ID format'),
});

export const interviewParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid application ID format'),
  interviewId: z.string().regex(objectIdRegex, 'Invalid interview ID format'),
});

const baseApplicationFields = {
  company: z
    .string()
    .trim()
    .min(1, 'Company name is required')
    .max(120, 'Company name cannot exceed 120 characters'),
  role: z
    .string()
    .trim()
    .min(1, 'Job title is required')
    .max(120, 'Job title cannot exceed 120 characters'),
  location: z.string().trim().max(120).optional().default(''),
  workMode: z.enum(WORK_MODES).optional().default('Remote'),
  source: z.enum(SOURCES).optional().default('LinkedIn'),
  jobUrl: optionalUrl,
  salaryMin: optionalSalary,
  salaryMax: optionalSalary,
  currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD']).optional().default('USD'),
  status: z.enum(APPLICATION_STATUSES).optional().default('Saved'),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  appliedDate: optionalDate,
  followUpDate: optionalDate,
  contactName: z.string().trim().max(100).optional().default(''),
  contactEmail: optionalEmail,
  notes: z.string().trim().max(5000).optional().default(''),
  tags: tagsSchema,
};

function validateSalaryRange(data, ctx) {
  if (
    data.salaryMin !== undefined &&
    data.salaryMin !== null &&
    data.salaryMax !== undefined &&
    data.salaryMax !== null &&
    data.salaryMax < data.salaryMin
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['salaryMax'],
      message: 'Maximum salary must be greater than or equal to minimum salary',
    });
  }
}

export const createApplicationSchema = z.object(baseApplicationFields).superRefine(validateSalaryRange);

export const updateApplicationSchema = z
  .object({
    company: baseApplicationFields.company.optional(),
    role: baseApplicationFields.role.optional(),
    location: z.string().trim().max(120).optional(),
    workMode: z.enum(WORK_MODES).optional(),
    source: z.enum(SOURCES).optional(),
    jobUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        { message: 'Must be a valid http:// or https:// URL' },
      )
      .optional(),
    salaryMin: optionalSalary,
    salaryMax: optionalSalary,
    currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD']).optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
    statusNote: z.string().trim().max(300).optional(),
    priority: z.enum(PRIORITIES).optional(),
    appliedDate: optionalDate,
    followUpDate: optionalDate,
    contactName: z.string().trim().max(100).optional(),
    contactEmail: z
      .string()
      .trim()
      .toLowerCase()
      .refine((val) => !val || /^\S+@\S+\.\S+$/.test(val), {
        message: 'Please provide a valid contact email',
      })
      .optional(),
    notes: z.string().trim().max(5000).optional(),
    tags: tagsSchema,
  })
  .superRefine(validateSalaryRange);

export const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
});

export const createInterviewSchema = z.object({
  title: z.string().trim().min(1, 'Round title is required').max(100),
  type: z.enum(INTERVIEW_TYPES).optional().default('Technical'),
  scheduledAt: z
    .union([z.string(), z.date()])
    .transform((val) => (val instanceof Date ? val : new Date(val)))
    .refine((val) => !Number.isNaN(val.getTime()), {
      message: 'Please provide a valid interview date and time',
    }),
  interviewer: z.string().trim().max(100).optional().default(''),
  meetingLink: optionalUrl,
  outcome: z.enum(INTERVIEW_OUTCOMES).optional().default('Pending'),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const updateInterviewSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    type: z.enum(INTERVIEW_TYPES).optional(),
    scheduledAt: z
      .union([z.string(), z.date()])
      .transform((val) => (val instanceof Date ? val : new Date(val)))
      .refine((val) => !Number.isNaN(val.getTime()), {
        message: 'Please provide a valid interview date and time',
      })
      .optional(),
    interviewer: z.string().trim().max(100).optional(),
    meetingLink: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        { message: 'Must be a valid http:// or https:// URL' },
      )
      .optional(),
    outcome: z.enum(INTERVIEW_OUTCOMES).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one interview field to update',
  });

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  status: z.enum([...APPLICATION_STATUSES, 'All']).optional().default('All'),
  priority: z.enum([...PRIORITIES, 'All']).optional().default('All'),
  workMode: z.enum([...WORK_MODES, 'All']).optional().default('All'),
  sortBy: z
    .enum(['updatedAt', 'appliedDate', 'followUpDate', 'company', 'salaryMax', 'priority'])
    .optional()
    .default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
