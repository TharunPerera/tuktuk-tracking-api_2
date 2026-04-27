import { Router } from 'express';
import * as deviceController from '../controllers/deviceController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { audit } from '../middleware/audit.js';
import { createDeviceSchema } from '../validators/tuktukValidator.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Devices
 *   description: GPS tracking device management
 */

router.get(
  '/',
  authenticate,
  authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN'),
  deviceController.list
);

router.post(
  '/',
  authenticate,
  authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN'),
  validate(createDeviceSchema),
  audit('REGISTER_DEVICE', 'Device'),
  deviceController.register
);

router.post(
  '/:id/regenerate-key',
  authenticate,
  authorize('HQ_ADMIN'),
  audit('REGENERATE_API_KEY', 'Device'),
  deviceController.regenerateKey
);

router.post(
  '/:id/deactivate',
  authenticate,
  authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN'),
  audit('DEACTIVATE_DEVICE', 'Device'),
  deviceController.deactivate
);

export default router;
