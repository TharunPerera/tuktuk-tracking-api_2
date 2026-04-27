import { Device, TukTuk } from '../models/index.js';
import { UnauthorizedError, ForbiddenError } from '../utils/apiResponse.js';

/**
 * Authenticate tracking device using API key
 * Used for location ping endpoints
 */
export const authenticateDevice = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-device-key'];
    const deviceSerial = req.headers['x-device-serial'];

    if (!apiKey || !deviceSerial) {
      throw new UnauthorizedError('Missing device credentials (X-Device-Key, X-Device-Serial)');
    }

    const apiKeyHash = Device.hashApiKey(apiKey);

    const device = await Device.findOne({
      where: { deviceSerial, apiKeyHash },
      include: [{ model: TukTuk, as: 'tuktuk' }],
    });

    if (!device) {
      throw new UnauthorizedError('Invalid device credentials');
    }

    if (!device.isActive) {
      throw new ForbiddenError('Device is deactivated');
    }

    if (!device.tuktuk || device.tuktuk.status !== 'ACTIVE') {
      throw new ForbiddenError('Vehicle is not active');
    }

    req.device = device;
    req.tuktuk = device.tuktuk;
    next();
  } catch (error) {
    next(error);
  }
};
