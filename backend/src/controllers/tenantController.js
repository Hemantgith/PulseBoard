import { Tenant } from '../models/Tenant.js';
import { TenantMember, ROLES } from '../models/TenantMember.js';
import { User } from '../models/User.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors.js';

export class TenantController {
  static async getCurrentTenant(req, res, next) {
    try {
      res.json({
        status: 'success',
        data: {
          tenant: req.tenant,
          role: req.role,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateCurrentTenant(req, res, next) {
    try {
      const { name, settings, plan } = req.body;
      const updates = {};
      if (name) updates.name = name;
      if (settings) updates.settings = settings;
      if (plan && req.role === ROLES.OWNER) updates.plan = plan;

      const updated = await Tenant.findByIdAndUpdate(req.tenantId, { $set: updates }, { new: true });
      res.json({
        status: 'success',
        data: { tenant: updated },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getMembers(req, res, next) {
    try {
      const members = await TenantMember.find({ tenantId: req.tenantId })
        .populate('userId', 'name email avatar status')
        .sort({ joinedAt: 1 })
        .lean();

      res.json({
        status: 'success',
        data: {
          members: members.map((m) => ({
            id: m._id,
            user: m.userId,
            role: m.role,
            status: m.status,
            joinedAt: m.joinedAt,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async addMember(req, res, next) {
    try {
      const { email, role = ROLES.MEMBER } = req.body;

      if (!email) {
        throw new BadRequestError('User email is required');
      }

      if (!Object.values(ROLES).includes(role)) {
        throw new BadRequestError(`Invalid role. Valid roles are: ${Object.values(ROLES).join(', ')}`);
      }

      // Check if user exists or create account
      let user = await User.findOne({ email });
      if (!user) {
        // Create initial placeholder account with temp password
        user = await User.create({
          name: email.split('@')[0],
          email,
          password: 'Password123!',
        });
      }

      // Check existing membership in this tenant
      const existing = await TenantMember.findOne({ tenantId: req.tenantId, userId: user._id });
      if (existing) {
        throw new BadRequestError('User is already a member of this organization');
      }

      const membership = await TenantMember.create({
        tenantId: req.tenantId,
        userId: user._id,
        role,
        status: 'active',
      });

      const populated = await TenantMember.findById(membership._id).populate('userId', 'name email avatar');

      res.status(201).json({
        status: 'success',
        data: {
          member: {
            id: populated._id,
            user: populated.userId,
            role: populated.role,
            status: populated.status,
            joinedAt: populated.joinedAt,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateMemberRole(req, res, next) {
    try {
      const { memberId } = req.params;
      const { role } = req.body;

      if (!Object.values(ROLES).includes(role)) {
        throw new BadRequestError(`Invalid role. Allowed: ${Object.values(ROLES).join(', ')}`);
      }

      const member = await TenantMember.findOne({ _id: memberId, tenantId: req.tenantId });
      if (!member) {
        throw new NotFoundError('Member not found in this tenant organization');
      }

      // Only Owner can assign or revoke Owner role
      if ((role === ROLES.OWNER || member.role === ROLES.OWNER) && req.role !== ROLES.OWNER) {
        throw new ForbiddenError('Only an organization Owner can manage Owner roles');
      }

      member.role = role;
      await member.save();

      res.json({
        status: 'success',
        data: { member },
      });
    } catch (err) {
      next(err);
    }
  }

  static async removeMember(req, res, next) {
    try {
      const { memberId } = req.params;
      const member = await TenantMember.findOne({ _id: memberId, tenantId: req.tenantId });
      if (!member) {
        throw new NotFoundError('Member not found in this organization');
      }

      if (member.role === ROLES.OWNER) {
        throw new ForbiddenError('Cannot remove organization Owner');
      }

      await TenantMember.deleteOne({ _id: memberId, tenantId: req.tenantId });

      res.json({
        status: 'success',
        message: 'Member removed from organization',
      });
    } catch (err) {
      next(err);
    }
  }
}
