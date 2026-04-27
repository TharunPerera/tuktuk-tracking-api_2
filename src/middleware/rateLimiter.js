import rateLimit from 'express-rate-limit';
import config from '../config/index.js';
import { ApiResponse } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

/**
 * Standard API rate limiter
 */
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', { ip: req.ip, path: req.path });
    return ApiResponse.error(res, 'Too many requests, please try again later', 429);
  },
});

/**
 * Strict limiter for authentication endpoints
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Auth rate limit exceeded', { ip: req.ip, email: req.body?.email });
    return ApiResponse.error(
      res,
      'Too many authentication attempts. Please try again in 15 minutes.',
      429
    );
  },
});

/**
 * Higher limit for device ping endpoints
 */
export const deviceLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: config.rateLimit.deviceMax,
  keyGenerator: (req) => req.headers['x-device-serial'] || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Device rate limit exceeded', {
      device: req.headers['x-device-serial'],
    });
    return ApiResponse.error(res, 'Device ping rate limit exceeded', 429);
  },
});
