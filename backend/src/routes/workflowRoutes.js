import { Router } from 'express';
import { WorkflowController } from '../controllers/workflowController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTenant, requireMinRole } from '../middleware/tenantRbac.js';
import { ROLES } from '../models/TenantMember.js';

const router = Router();

router.use(authenticate, requireTenant);

// Workflow Rules List and Details
router.get('/', WorkflowController.getWorkflows);
router.get('/:id', WorkflowController.getWorkflowById);

// Workflow Modifications (Admins & Owners only)
router.post('/', requireMinRole(ROLES.ADMIN), WorkflowController.createWorkflow);
router.patch('/:id', requireMinRole(ROLES.ADMIN), WorkflowController.updateWorkflow);
router.delete('/:id', requireMinRole(ROLES.ADMIN), WorkflowController.deleteWorkflow);
router.post('/:id/test', requireMinRole(ROLES.ADMIN), WorkflowController.testWorkflow);

export default router;
