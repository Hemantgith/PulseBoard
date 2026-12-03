import { Router } from 'express';
import { TaskController } from '../controllers/taskController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTenant, requireMinRole } from '../middleware/tenantRbac.js';
import { ROLES } from '../models/TenantMember.js';

const router = Router();

router.use(authenticate, requireTenant);

// Tasks List & Specific Task
router.get('/project/:projectId', TaskController.getTasks);
router.get('/:id', TaskController.getTaskById);

// Task Modifications (Requires at least Member role)
router.post('/project/:projectId', requireMinRole(ROLES.MEMBER), TaskController.createTask);
router.patch('/:id', requireMinRole(ROLES.MEMBER), TaskController.updateTask);
router.patch('/:id/move', requireMinRole(ROLES.MEMBER), TaskController.moveTask);

// Task Deletion (Role checked inside TaskService for ownership rules)
router.delete('/:id', TaskController.deleteTask);

export default router;
