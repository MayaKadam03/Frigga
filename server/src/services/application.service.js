import mongoose from 'mongoose';
import { Application, APPLICATION_STATUSES } from '../models/Application.js';
import { ApiError } from '../middleware/errorHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Neutralize spreadsheet formula injection (CWE-1236)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

export async function listApplications(userId, query) {
  const { search, status, priority, workMode, sortBy, sortOrder, page, limit } = query;

  const filter = { user: new mongoose.Types.ObjectId(userId) };

  if (status && status !== 'All') filter.status = status;
  if (priority && priority !== 'All') filter.priority = priority;
  if (workMode && workMode !== 'All') filter.workMode = workMode;

  if (search) {
    const safePattern = escapeRegex(search);
    const regex = new RegExp(safePattern, 'i');
    filter.$or = [
      { company: regex },
      { role: regex },
      { location: regex },
      { tags: regex },
      { notes: regex },
    ];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;

  if (sortBy === 'priority') {
    const [result] = await Application.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'High'] }, then: PRIORITY_RANK.High },
                { case: { $eq: ['$priority', 'Medium'] }, then: PRIORITY_RANK.Medium },
                { case: { $eq: ['$priority', 'Low'] }, then: PRIORITY_RANK.Low },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: direction, updatedAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    const total = result?.totalCount?.[0]?.count ?? 0;
    const items = (result?.items ?? []).map((doc) => {
      const { _id, __v, priorityRank: _rank, ...rest } = doc;
      return {
        ...rest,
        id: _id.toString(),
        user: rest.user.toString(),
        interviews: (rest.interviews || []).map(({ _id: iId, ...iRest }) => ({
          ...iRest,
          id: iId?.toString?.() ?? iId,
        })),
      };
    });

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const sort = { [sortBy]: direction, _id: direction };

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sort).skip(skip).limit(limit),
    Application.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => doc.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getApplicationById(userId, applicationId) {
  const application = await Application.findOne({ _id: applicationId, user: userId });
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }
  return application;
}

export async function createApplication(userId, data) {
  const status = data.status || 'Saved';
  const shouldSetAppliedDate =
    !data.appliedDate && status !== 'Saved';

  const application = await Application.create({
    ...data,
    user: userId,
    appliedDate: shouldSetAppliedDate ? new Date() : data.appliedDate ?? null,
    statusHistory: [
      {
        from: null,
        to: status,
        changedAt: new Date(),
        note: 'Application created',
      },
    ],
  });

  return application.toJSON();
}

export async function updateApplication(userId, applicationId, data) {
  const application = await getApplicationById(userId, applicationId);
  const { statusNote, ...updates } = data;

  const nextMin = updates.salaryMin !== undefined ? updates.salaryMin : application.salaryMin;
  const nextMax = updates.salaryMax !== undefined ? updates.salaryMax : application.salaryMax;
  if (nextMin !== null && nextMax !== null && nextMax < nextMin) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'salaryMax',
        message: 'Maximum salary must be greater than or equal to minimum salary',
      },
    ]);
  }

  const previousStatus = application.status;
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      application[key] = value;
    }
  }

  if (updates.status && updates.status !== previousStatus) {
    application.statusHistory.push({
      from: previousStatus,
      to: updates.status,
      changedAt: new Date(),
      note: statusNote || `Moved from ${previousStatus} to ${updates.status}`,
    });
    if (!application.appliedDate && updates.status !== 'Saved') {
      application.appliedDate = new Date();
    }
  }

  await application.save();
  return application.toJSON();
}

export async function updateApplicationStatus(userId, applicationId, { status, note }) {
  const application = await getApplicationById(userId, applicationId);
  const previousStatus = application.status;

  if (previousStatus !== status) {
    application.status = status;
    application.statusHistory.push({
      from: previousStatus,
      to: status,
      changedAt: new Date(),
      note: note || `Moved from ${previousStatus} to ${status}`,
    });
    if (!application.appliedDate && status !== 'Saved') {
      application.appliedDate = new Date();
    }
    await application.save();
  }

  return application.toJSON();
}

export async function deleteApplication(userId, applicationId) {
  const deleted = await Application.findOneAndDelete({ _id: applicationId, user: userId });
  if (!deleted) {
    throw new ApiError(404, 'Application not found');
  }
  return { id: applicationId };
}

export async function addInterviewRound(userId, applicationId, data) {
  const application = await getApplicationById(userId, applicationId);
  application.interviews.push(data);
  await application.save();
  return application.toJSON();
}

export async function updateInterviewRound(userId, applicationId, interviewId, data) {
  const application = await getApplicationById(userId, applicationId);
  const round = application.interviews.id(interviewId);
  if (!round) {
    throw new ApiError(404, 'Interview round not found');
  }
  Object.assign(round, data);
  await application.save();
  return application.toJSON();
}

export async function deleteInterviewRound(userId, applicationId, interviewId) {
  const application = await getApplicationById(userId, applicationId);
  const round = application.interviews.id(interviewId);
  if (!round) {
    throw new ApiError(404, 'Interview round not found');
  }
  round.deleteOne();
  await application.save();
  return application.toJSON();
}

export async function getDashboardAnalytics(userId, weeklyGoal = 5) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay();
  const diff = day === 0 ? 6 : day - 1; // Monday start
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - diff);

  const sixWeeksAgo = new Date(startOfWeek);
  sixWeeksAgo.setDate(sixWeeksAgo.getDate() - 35);

  const in14Days = new Date(now);
  in14Days.setDate(in14Days.getDate() + 14);
  in14Days.setHours(23, 59, 59, 999);

  const [aggregation] = await Application.aggregate([
    { $match: { user: ownerId } },
    {
      $facet: {
        statusCounts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        sourceCounts: [
          { $group: { _id: '$source', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        workModeCounts: [
          { $group: { _id: '$workMode', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        weeklyApplied: [
          {
            $match: {
              appliedDate: { $gte: startOfWeek },
              status: { $ne: 'Saved' },
            },
          },
          { $count: 'count' },
        ],
        weeklyTrend: [
          {
            $match: {
              appliedDate: { $gte: sixWeeksAgo },
              status: { $ne: 'Saved' },
            },
          },
          {
            $group: {
              _id: {
                year: { $isoWeekYear: '$appliedDate' },
                week: { $isoWeek: '$appliedDate' },
              },
              count: { $sum: 1 },
              minDate: { $min: '$appliedDate' },
            },
          },
          { $sort: { '_id.year': 1, '_id.week': 1 } },
        ],
        upcomingFollowUps: [
          {
            $match: {
              followUpDate: { $ne: null, $lte: in14Days },
              status: { $nin: ['Rejected', 'Withdrawn', 'Offer'] },
            },
          },
          { $sort: { followUpDate: 1 } },
          { $limit: 6 },
          {
            $project: {
              _id: 1,
              company: 1,
              role: 1,
              status: 1,
              priority: 1,
              followUpDate: 1,
            },
          },
        ],
        upcomingInterviews: [
          { $unwind: '$interviews' },
          {
            $match: {
              'interviews.scheduledAt': { $gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
              'interviews.outcome': 'Pending',
            },
          },
          { $sort: { 'interviews.scheduledAt': 1 } },
          { $limit: 6 },
          {
            $project: {
              applicationId: '$_id',
              company: 1,
              role: 1,
              interviewId: '$interviews._id',
              title: '$interviews.title',
              type: '$interviews.type',
              scheduledAt: '$interviews.scheduledAt',
              interviewer: '$interviews.interviewer',
            },
          },
        ],
        recentApplications: [
          { $sort: { updatedAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 1,
              company: 1,
              role: 1,
              status: 1,
              priority: 1,
              workMode: 1,
              updatedAt: 1,
            },
          },
        ],
      },
    },
  ]);

  const countsMap = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
  for (const entry of aggregation.statusCounts) {
    if (entry._id in countsMap) {
      countsMap[entry._id] = entry.count;
    }
  }

  const totalApplications = Object.values(countsMap).reduce((sum, n) => sum + n, 0);
  const totalApplied = totalApplications - countsMap.Saved;
  const activePipeline = countsMap.Applied + countsMap.Screening + countsMap.Interview + countsMap.Offer;
  const progressedPastApplied = countsMap.Screening + countsMap.Interview + countsMap.Offer;
  const responseRate = totalApplied > 0 ? Math.round((progressedPastApplied / totalApplied) * 100) : 0;
  const interviewRate = totalApplied > 0 ? Math.round(((countsMap.Interview + countsMap.Offer) / totalApplied) * 100) : 0;
  const appliedThisWeek = aggregation.weeklyApplied?.[0]?.count ?? 0;

  return {
    summary: {
      totalApplications,
      totalApplied,
      activePipeline,
      interviewsActive: countsMap.Interview,
      offers: countsMap.Offer,
      responseRate,
      interviewRate,
      appliedThisWeek,
      weeklyGoal,
    },
    statusBreakdown: APPLICATION_STATUSES.map((status) => ({
      status,
      count: countsMap[status],
    })),
    sourceBreakdown: aggregation.sourceCounts.map((item) => ({
      source: item._id || 'Other',
      count: item.count,
    })),
    workModeBreakdown: aggregation.workModeCounts.map((item) => ({
      workMode: item._id || 'Remote',
      count: item.count,
    })),
    weeklyTrend: aggregation.weeklyTrend.map((item) => ({
      label: `W${item._id.week}`,
      year: item._id.year,
      week: item._id.week,
      count: item.count,
    })),
    upcomingFollowUps: aggregation.upcomingFollowUps.map(({ _id, ...rest }) => ({
      id: _id.toString(),
      ...rest,
    })),
    upcomingInterviews: aggregation.upcomingInterviews.map((item) => ({
      ...item,
      applicationId: item.applicationId.toString(),
      interviewId: item.interviewId.toString(),
    })),
    recentApplications: aggregation.recentApplications.map(({ _id, ...rest }) => ({
      id: _id.toString(),
      ...rest,
    })),
  };
}

export async function exportApplicationsCsv(userId) {
  const applications = await Application.find({ user: userId }).sort({ updatedAt: -1 }).lean();

  const headers = [
    'Company',
    'Role',
    'Status',
    'Priority',
    'Work Mode',
    'Location',
    'Source',
    'Salary Min',
    'Salary Max',
    'Currency',
    'Applied Date',
    'Follow-up Date',
    'Contact Name',
    'Contact Email',
    'Job URL',
    'Tags',
    'Interview Count',
    'Notes',
  ];

  const rows = applications.map((app) => [
    app.company,
    app.role,
    app.status,
    app.priority,
    app.workMode,
    app.location,
    app.source,
    app.salaryMin ?? '',
    app.salaryMax ?? '',
    app.currency,
    app.appliedDate ? new Date(app.appliedDate).toISOString().slice(0, 10) : '',
    app.followUpDate ? new Date(app.followUpDate).toISOString().slice(0, 10) : '',
    app.contactName,
    app.contactEmail,
    app.jobUrl,
    (app.tags || []).join('; '),
    (app.interviews || []).length,
    app.notes,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
