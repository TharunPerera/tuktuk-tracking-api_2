import { Router } from 'express';
import sequelize from '../config/database.js';
import { ApiResponse, asyncHandler } from '../utils/apiResponse.js';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 */
router.get('/health', asyncHandler(async (req, res) => {
  let dbStatus = 'down';
  try {
    await sequelize.authenticate();
    dbStatus = 'up';
  } catch (e) {
    dbStatus = 'down';
  }

  const status = dbStatus === 'up' ? 'healthy' : 'degraded';
  const code = dbStatus === 'up' ? 200 : 503;

  res.status(code).json({
    status,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      database: dbStatus,
    },
    memory: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB',
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
    },
  });
}));

/**
 * @swagger
 * /:
 *   get:
 *     summary: API root - service info
 *     tags: [System]
 */
router.get('/', (req, res) => {
  return ApiResponse.success(res, {
    name: 'Sri Lanka Tuk-Tuk Tracking API',
    version: '1.0.0',
    documentation: `${req.protocol}://${req.get('host')}/api-docs`,
    health: `${req.protocol}://${req.get('host')}/health`,
    api: `${req.protocol}://${req.get('host')}/api/v1`,
  }, 'Welcome to the Sri Lanka Police Tuk-Tuk Tracking API');
});

export default router;
