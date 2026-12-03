import { Router } from 'express';
import { TenantController } from '../controllers/tenantController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTenant, requireRole, requireMinRole } from '../middleware/tenantRbac.js';
import { ROLES } from '../models/TenantMember.js';

const router = Router();

// Base middleware for all tenant operations
router.use(authenticate, requireTenant);

// Current Tenant Operations
router.get('/current', TenantController.getCurrentTenant);
router.put('/current', requireMinRole(ROLES.ADMIN), TenantController.updateCurrentTenant);

// Member Management
router.get('/current/members', TenantController.getMembers);
router.post('/current/members', requireMinRole(ROLES.ADMIN), TenantController.addMember);
router.patch('/current/members/:memberId', requireMinRole(ROLES.ADMIN), TenantController.updateMemberRole);
router.delete('/current/members/:memberId', requireMinRole(ROLES.ADMIN), TenantController.removeMember);

export default router;
