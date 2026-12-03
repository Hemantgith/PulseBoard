import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { TenantMember, ROLES } from '../models/TenantMember.js';
import { generateTokens, verifyRefreshToken } from '../utils/tokenUtils.js';
import { BadRequestError, UnauthorizedError, NotFoundError } from '../utils/errors.js';

export class AuthController {
  static async register(req, res, next) {
    try {
      const { name, email, password, organizationName } = req.body;

      if (!name || !email || !password) {
        throw new BadRequestError('Name, email, and password are required');
      }

      const existingUser = await User.findOne({ email }).lean();
      if (existingUser) {
        throw new BadRequestError('Email address already in use');
      }

      // Create User
      const user = new User({ name, email, password });
      await user.save();

      // Create default Organization / Tenant for the user
      const orgName = organizationName || `${name.split(' ')[0]}'s Workspace`;
      const slug = `${orgName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;

      const tenant = await Tenant.create({
        name: orgName,
        slug,
      });

      // Assign user as Owner of new Tenant
      await TenantMember.create({
        tenantId: tenant._id,
        userId: user._id,
        role: ROLES.OWNER,
      });

      user.defaultTenantId = tenant._id;
      await user.save();

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        tenantId: tenant._id.toString(),
      };

      const tokens = generateTokens(tokenPayload);

      res.status(201).json({
        status: 'success',
        data: {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
          },
          tenant: {
            id: tenant._id,
            name: tenant.name,
            slug: tenant.slug,
            role: ROLES.OWNER,
          },
          tokens,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password, tenantId } = req.body;

      if (!email || !password) {
        throw new BadRequestError('Email and password are required');
      }

      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        throw new UnauthorizedError('Invalid email or password');
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        throw new UnauthorizedError('Invalid email or password');
      }

      // Fetch user's tenant memberships
      const memberships = await TenantMember.find({ userId: user._id, status: 'active' })
        .populate('tenantId', 'name slug plan')
        .lean();

      if (memberships.length === 0) {
        throw new UnauthorizedError('You are not associated with any active organization');
      }

      // Select active tenant
      let selectedMembership = memberships[0];
      if (tenantId) {
        const found = memberships.find((m) => m.tenantId?._id?.toString() === tenantId);
        if (found) selectedMembership = found;
      }

      const activeTenant = selectedMembership.tenantId;

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        tenantId: activeTenant._id.toString(),
      };

      const tokens = generateTokens(tokenPayload);

      res.json({
        status: 'success',
        data: {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
          },
          currentTenant: {
            id: activeTenant._id,
            name: activeTenant.name,
            slug: activeTenant.slug,
            plan: activeTenant.plan,
            role: selectedMembership.role,
          },
          tenants: memberships.map((m) => ({
            id: m.tenantId._id,
            name: m.tenantId.name,
            slug: m.tenantId.slug,
            plan: m.tenantId.plan,
            role: m.role,
          })),
          tokens,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async me(req, res, next) {
    try {
      const user = await User.findById(req.user.id).lean();
      if (!user) {
        throw new NotFoundError('User not found');
      }

      const memberships = await TenantMember.find({ userId: user._id, status: 'active' })
        .populate('tenantId', 'name slug plan')
        .lean();

      res.json({
        status: 'success',
        data: {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
          },
          tenants: memberships.map((m) => ({
            id: m.tenantId._id,
            name: m.tenantId.name,
            slug: m.tenantId.slug,
            plan: m.tenantId.plan,
            role: m.role,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async switchTenant(req, res, next) {
    try {
      const { targetTenantId } = req.body;
      if (!targetTenantId) {
        throw new BadRequestError('targetTenantId is required');
      }

      const membership = await TenantMember.findOne({
        userId: req.user.id,
        tenantId: targetTenantId,
        status: 'active',
      })
        .populate('tenantId', 'name slug plan')
        .lean();

      if (!membership) {
        throw new UnauthorizedError('You do not belong to this organization');
      }

      const tokenPayload = {
        userId: req.user.id,
        email: req.user.email,
        tenantId: targetTenantId,
      };

      const tokens = generateTokens(tokenPayload);

      res.json({
        status: 'success',
        data: {
          currentTenant: {
            id: membership.tenantId._id,
            name: membership.tenantId.name,
            slug: membership.tenantId.slug,
            plan: membership.tenantId.plan,
            role: membership.role,
          },
          tokens,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        throw new BadRequestError('Refresh token required');
      }

      const decoded = verifyRefreshToken(refreshToken);
      const user = await User.findById(decoded.userId).lean();
      if (!user || user.status !== 'active') {
        throw new UnauthorizedError('User invalid');
      }

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        tenantId: decoded.tenantId,
      };

      const tokens = generateTokens(tokenPayload);

      res.json({
        status: 'success',
        data: { tokens },
      });
    } catch (err) {
      next(err);
    }
  }
}
