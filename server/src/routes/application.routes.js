import { Router } from 'express';
import * as applicationController from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  createInterviewSchema,
  idParamSchema,
  interviewParamSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
  updateInterviewSchema,
  updateStatusSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(requireAuth);

// Static routes must be registered before parameterized /:id routes
router.get('/analytics/summary', applicationController.analytics);
router.get('/export/csv', applicationController.exportCsv);

router.get('/', validate({ query: listApplicationsQuerySchema }), applicationController.list);
router.post('/', validate({ body: createApplicationSchema }), applicationController.create);

router.get('/:id', validate({ params: idParamSchema }), applicationController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateApplicationSchema }),
  applicationController.update,
);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateStatusSchema }),
  applicationController.updateStatus,
);
router.delete('/:id', validate({ params: idParamSchema }), applicationController.remove);

router.post(
  '/:id/interviews',
  validate({ params: idParamSchema, body: createInterviewSchema }),
  applicationController.addInterview,
);
router.patch(
  '/:id/interviews/:interviewId',
  validate({ params: interviewParamSchema, body: updateInterviewSchema }),
  applicationController.updateInterview,
);
router.delete(
  '/:id/interviews/:interviewId',
  validate({ params: interviewParamSchema }),
  applicationController.removeInterview,
);

export default router;
