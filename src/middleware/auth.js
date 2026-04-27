import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { User } from '../models/index.js';
import { UnauthorizedError, ForbiddenError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

/**
 * Verify JWT token and attach user to request
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }

    const token = authHeader.substring(7);

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      }
      throw new UnauthorizedError('Invalid token');
    }

    const user = await User.findByPk(decoded.userId);

    if (!user) {
      throw new UnauthorizedError('User no longer exists');
    }

    if (!user.isActive) {
      throw new ForbiddenError('Account is deactivated');
    }

    req.user = user;
    req.tokenPayload = decoded;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Authorize specific roles
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('Unauthorized access attempt', {
        userId: req.user.id,
        role: req.user.role,
        requiredRoles: allowedRoles,
        path: req.path,
      });
      return next(new ForbiddenError('Insufficient permissions for this resource'));
    }

    next();
  };
};

/**
 * Scope-based access: ensure user can only access data within their jurisdiction
 * HQ_ADMIN: full access
 * PROVINCIAL_ADMIN: only their province
 * DISTRICT_ADMIN: only their district
 * STATION_OFFICER: only their district (read-only typically)
 */
export const enforceScope = (req, res, next) => {
  if (!req.user) {
    return next(new UnauthorizedError('Authentication required'));
  }

  const { role, provinceId, districtId } = req.user;

  // HQ has unrestricted access
  if (role === 'HQ_ADMIN') {
    req.scope = { unrestricted: true };
    return next();
  }

  if (role === 'PROVINCIAL_ADMIN') {
    if (!provinceId) {
      return next(new ForbiddenError('Provincial admin must be assigned a province'));
    }
    req.scope = { provinceId };
    return next();
  }

  if (role === 'DISTRICT_ADMIN' || role === 'STATION_OFFICER') {
    if (!districtId) {
      return next(new ForbiddenError('User must be assigned a district'));
    }
    req.scope = { districtId, provinceId };
    return next();
  }

  next(new ForbiddenError('Invalid role configuration'));
};
