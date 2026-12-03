import mongoose from 'mongoose';
import { Tenant } from '../models/Tenant.js';
import { TenantMember, ROLES, ROLE_HIERARCHY } from '../models/TenantMember.js';
import { ForbiddenError, NotFoundError, BadRequestError } from '../utils/errors.js';

/**
 * Middleware that resolves tenant context from request headers, params, or user defaults,
 * and validates that the authenticated user is an active member with an assigned role in this tenant.
 */
export const requireTenant = async (req, res, next) => {
  try {
    const rawTenantId =
      req.headers['x-tenant-id'] ||
      req.params.tenantId ||
      req.query.tenantId ||
      req.user?.defaultTenantId;

    if (!rawTenantId) {
      throw new BadRequestError('Tenant context is required. Provide x-tenant-id header or select a workspace.');
    }

    if (!mongoose.Types.ObjectId.isValid(rawTenantId)) {
      throw new BadRequestError('Invalid Tenant ID format');
    }

    const tenant = await Tenant.findById(rawTenantId).lean();
    if (!tenant) {
      throw new NotFoundError('Tenant organization not found');
    }

    // Verify tenant membership & active status
    const membership = await TenantMember.findOne({
      tenantId: tenant._id,
      userId: req.user._id,
      status: 'active',
    }).lean();

    if (!membership) {
      throw new ForbiddenError('Strict isolation: You are not an active member of this organization');
    }

    // Attach verified tenant context to request
    req.tenant = tenant;
    req.tenantId = tenant._id;
    req.tenantMember = membership;
    req.role = membership.role;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware that checks if the user's role in the current tenant matches the required role(s).
 * Accepts either:
 * - Specific array of roles: ['Owner', 'Admin']
 * - Single role string
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.role) {
      return next(new ForbiddenError('No tenant role context found on request'));
    }

    // Flatten if passed as array or multiple args
    const flatRoles = allowedRoles.flat();

    if (!flatRoles.includes(req.role)) {
      return next(
        new ForbiddenError(
          `Permission denied: Action requires one of [${flatRoles.join(', ')}], but your role is '${req.role}'`
        )
      );
    }

    next();
  };
};

/**
 * Middleware requiring a minimum role in the hierarchy:
 * Hierarchy: Owner (4) > Admin (3) > Member (2) > Viewer (1)
 */
export const requireMinRole = (minRole) => {
  return (req, res, next) => {
    if (!req.role) {
      return next(new ForbiddenError('No tenant role context found on request'));
    }

    const userLevel = ROLE_HIERARCHY[req.role] || 0;
    const requiredLevel = ROLE_HIERARCHY[minRole] || 0;

    if (userLevel < requiredLevel) {
      return next(
        new ForbiddenError(
          `Permission denied: Action requires minimum role of '${minRole}', but your role is '${req.role}'`
        )
      );
    }

    next();
  };
};

/**
 * Helper to ensure a resource strictly belongs to the current tenant.
 * Rejects cross-tenant access and prevents tenant ID spoofing.
 */
export const ensureTenantMatch = (resourceTenantId, currentTenantId) => {
  if (!resourceTenantId || !currentTenantId) return false;
  return resourceTenantId.toString() === currentTenantId.toString();
};
