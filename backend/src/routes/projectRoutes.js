import { Router } from 'express';
import { ProjectController } from '../controllers/projectController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTenant, requireMinRole, requireRole } from '../middleware/tenantRbac.js';
import { ROLES } from '../models/TenantMember.js';

const router = Router();

router.use(authenticate, requireTenant);

// Project List and Details
router.get('/', ProjectController.getProjects);
router.get('/:id', ProjectController.getProjectById);

// Project Creation (Member, Admin, Owner)
router.post('/', requireMinRole(ROLES.MEMBER), ProjectController.createProject);

// Project Modification (Admin, Owner)
router.put('/:id', requireMinRole(ROLES.ADMIN), ProjectController.updateProject);
router.delete('/:id', requireMinRole(ROLES.ADMIN), ProjectController.deleteProject);

export default router;
