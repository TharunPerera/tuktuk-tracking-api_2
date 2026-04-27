import { Router } from 'express';
import * as tuktukController from '../controllers/tuktukController.js';
import { authenticate, authorize, enforceScope } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { audit } from '../middleware/audit.js';
import {
  createTukTukSchema,
  updateTukTukSchema,
  listTukTukQuerySchema,
  historyQuerySchema,
  liveQuerySchema,
} from '../validators/tuktukValidator.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Tuk-Tuks
 *   description: Three-wheeler vehicle management
 */

/**
 * @swagger
 * /api/v1/tuktuks:
 *   get:
 *     summary: List tuk-tuks (paginated, filterable)
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *       - { in: query, name: provinceId, schema: { type: integer } }
 *       - { in: query, name: districtId, schema: { type: integer } }
 *       - { in: query, name: status, schema: { type: string, enum: [ACTIVE, INACTIVE, SUSPENDED, IMPOUNDED] } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: sort, schema: { type: string } }
 *       - { in: query, name: order, schema: { type: string, enum: [asc, desc] } }
 */
router.get(
  '/',
  authenticate,
  enforceScope,
  validate(listTukTukQuerySchema, 'query'),
  tuktukController.list
);

/**
 * @swagger
 * /api/v1/tuktuks/live:
 *   get:
 *     summary: Get live locations of all tuk-tuks in scope
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/live',
  authenticate,
  enforceScope,
  validate(liveQuerySchema, 'query'),
  tuktukController.liveLocations
);

/**
 * @swagger
 * /api/v1/tuktuks/{id}:
 *   get:
 *     summary: Get tuk-tuk by ID
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id', authenticate, enforceScope, tuktukController.getById);

/**
 * @swagger
 * /api/v1/tuktuks/{id}/live:
 *   get:
 *     summary: Get latest live location for a specific tuk-tuk
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id/live', authenticate, enforceScope, tuktukController.liveSingle);

/**
 * @swagger
 * /api/v1/tuktuks/{id}/history:
 *   get:
 *     summary: Get historical movement log for a tuk-tuk
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: from, required: true, schema: { type: string, format: date-time } }
 *       - { in: query, name: to, required: true, schema: { type: string, format: date-time } }
 */
router.get(
  '/:id/history',
  authenticate,
  enforceScope,
  validate(historyQuerySchema, 'query'),
  audit('VIEW_HISTORY', 'TukTuk'),
  tuktukController.history
);

/**
 * @swagger
 * /api/v1/tuktuks:
 *   post:
 *     summary: Register a new tuk-tuk
 *     tags: [Tuk-Tuks]
 *     security: [{ bearerAuth: [] }]
 */
router.post(
  '/',
  authenticate,
  authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN', 'DISTRICT_ADMIN'),
  validate(createTukTukSchema),
  audit('CREATE_TUKTUK', 'TukTuk'),
  tuktukController.create
);

router.put(
  '/:id',
  authenticate,
  authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN', 'DISTRICT_ADMIN'),
  enforceScope,
  validate(updateTukTukSchema),
  audit('UPDATE_TUKTUK', 'TukTuk'),
  tuktukController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('HQ_ADMIN'),
  enforceScope,
  audit('DELETE_TUKTUK', 'TukTuk'),
  tuktukController.remove
);

export default router;
