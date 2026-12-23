import * as applicationService from '../services/application.service.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const result = await applicationService.listApplications(req.user._id, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const application = await applicationService.getApplicationById(req.user._id, req.params.id);
  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const create = asyncHandler(async (req, res) => {
  const application = await applicationService.createApplication(req.user._id, req.body);
  res.status(201).json({
    success: true,
    data: { application },
  });
});

export const update = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplication(req.user._id, req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: { application },
  });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplicationStatus(
    req.user._id,
    req.params.id,
    req.body,
  );
  res.status(200).json({
    success: true,
    data: { application },
  });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await applicationService.deleteApplication(req.user._id, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const addInterview = asyncHandler(async (req, res) => {
  const application = await applicationService.addInterviewRound(req.user._id, req.params.id, req.body);
  res.status(201).json({
    success: true,
    data: { application },
  });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const application = await applicationService.updateInterviewRound(
    req.user._id,
    req.params.id,
    req.params.interviewId,
    req.body,
  );
  res.status(200).json({
    success: true,
    data: { application },
  });
});

export const removeInterview = asyncHandler(async (req, res) => {
  const application = await applicationService.deleteInterviewRound(
    req.user._id,
    req.params.id,
    req.params.interviewId,
  );
  res.status(200).json({
    success: true,
    data: { application },
  });
});

export const analytics = asyncHandler(async (req, res) => {
  const data = await applicationService.getDashboardAnalytics(req.user._id, req.user.weeklyGoal);
  res.status(200).json({
    success: true,
    data,
  });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const csv = await applicationService.exportApplicationsCsv(req.user._id);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="applytrack-applications.csv"');
  res.status(200).send(csv);
});
