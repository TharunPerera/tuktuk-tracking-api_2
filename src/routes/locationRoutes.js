import { Router } from 'express';
import * as locationController from '../controllers/locationController.js';
import { authenticateDevice } from '../middleware/deviceAuth.js';
import { validate } from '../middleware/validate.js';
import { deviceLimiter } from '../middleware/rateLimiter.js';
import {
  locationPingSchema,
  batchPingSchema,
} from '../validators/tuktukValidator.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Location Pings
 *   description: GPS location updates from tracking devices (device-authenticated)
 */

/**
 * @swagger
 * /api/v1/pings:
 *   post:
 *     summary: Submit a single location ping (device-authenticated)
 *     tags: [Location Pings]
 *     parameters:
 *       - { in: header, name: X-Device-Serial, required: true, schema: { type: string } }
 *       - { in: header, name: X-Device-Key, required: true, schema: { type: string } }
 */
router.post(
  '/',
  deviceLimiter,
  authenticateDevice,
  validate(locationPingSchema),
  locationController.recordPing
);

/**
 * @swagger
 * /api/v1/pings/batch:
 *   post:
 *     summary: Submit multiple location pings in a batch
 *     tags: [Location Pings]
 */
router.post(
  '/batch',
  deviceLimiter,
  authenticateDevice,
  validate(batchPingSchema),
  locationController.recordBatch
);

export default router;
