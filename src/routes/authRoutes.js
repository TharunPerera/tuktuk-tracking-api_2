import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { audit } from '../middleware/audit.js';
import {
  loginSchema,
  refreshTokenSchema,
  registerUserSchema,
  changePasswordSchema,
} from '../validators/authValidator.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication endpoints
 */

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful }
 *       401: { description: Invalid credentials }
 *       429: { description: Too many requests }
 */
router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  audit('USER_LOGIN', 'User'),
  authController.login
);

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Authentication]
 */
router.post('/refresh', validate(refreshTokenSchema), authController.refresh);

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Logout (revokes refresh token)
 *     tags: [Authentication]
 */
router.post('/logout', authController.logout);

/**
 * @swagger
 * /api/v1/auth/logout-all:
 *   post:
 *     summary: Logout from all devices
 *     tags: [Authentication]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/logout-all', authenticate, authController.logoutAll);

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/me', authenticate, authController.me);

router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  audit('CHANGE_PASSWORD', 'User'),
  authController.changePassword
);

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user (HQ_ADMIN only)
 *     tags: [Authentication]
 *     security: [{ bearerAuth: [] }]
 */
router.post(
  '/register',
  authenticate,
  authorize('HQ_ADMIN'),
  validate(registerUserSchema),
  audit('REGISTER_USER', 'User'),
  authController.register
);

export default router;
