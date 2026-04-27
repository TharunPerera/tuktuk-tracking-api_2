import { Router } from 'express';
import authRoutes from './authRoutes.js';
import tuktukRoutes from './tuktukRoutes.js';
import locationRoutes from './locationRoutes.js';
import deviceRoutes from './deviceRoutes.js';
import masterDataRoutes from './masterDataRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/tuktuks', tuktukRoutes);
router.use('/pings', locationRoutes);
router.use('/devices', deviceRoutes);
router.use('/', masterDataRoutes);

export default router;
