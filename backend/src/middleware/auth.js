import { verifyAccessToken } from '../utils/tokenUtils.js';
import { User } from '../models/User.js';
import { UnauthorizedError } from '../utils/errors.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No authentication token provided');
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      }
      throw new UnauthorizedError('Invalid authentication token');
    }

    const user = await User.findById(decoded.userId).lean();
    if (!user || user.status !== 'active') {
      throw new UnauthorizedError('User account is inactive or not found');
    }

    // Attach user payload to request
    req.user = {
      id: user._id.toString(),
      _id: user._id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      defaultTenantId: decoded.tenantId || user.defaultTenantId?.toString(),
    };

    next();
  } catch (error) {
    next(error);
  }
};
