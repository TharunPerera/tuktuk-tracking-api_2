import { v4 as uuidv4 } from 'uuid';
import { AuditLog } from '../models/index.js';
import logger from '../utils/logger.js';

/**
 * Adds a unique request ID to each request for traceability
 */
export const requestId = (req, res, next) => {
  req.requestId = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.requestId);
  next();
};

/**
 * Audit log middleware factory
 * Logs important actions to the database
 */
export const audit = (action, resourceType = null) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function (data) {
      // Log only after response is determined
      const status = res.statusCode < 400 ? 'SUCCESS' : 'FAILURE';
      const resourceId = data?.data?.id || req.params?.id || null;

      AuditLog.create({
        userId: req.user?.id || null,
        action,
        resourceType,
        resourceId: resourceId ? String(resourceId) : null,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.substring(0, 255),
        status,
        metadata: {
          method: req.method,
          path: req.originalUrl,
          requestId: req.requestId,
        },
      }).catch((err) => logger.error('Failed to write audit log', { error: err.message }));

      return originalJson(data);
    };

    next();
  };
};
