import { Router } from 'express';
import * as masterController from '../controllers/masterDataController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Master Data
 *   description: Provinces, districts, and police stations
 */

router.get('/provinces', authenticate, masterController.listProvinces);
router.get('/provinces/:id', authenticate, masterController.getProvince);
router.get('/districts', authenticate, masterController.listDistricts);
router.get('/districts/:id', authenticate, masterController.getDistrict);
router.get('/stations', authenticate, masterController.listStations);
router.get('/stations/:id', authenticate, masterController.getStation);

export default router;
