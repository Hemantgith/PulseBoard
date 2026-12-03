import { Router } from 'express';
import { ActivityController } from '../controllers/activityController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTenant } from '../middleware/tenantRbac.js';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/project/:projectId', ActivityController.getProjectActivities);

export default router;
