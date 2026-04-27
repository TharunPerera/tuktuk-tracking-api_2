import { Device, TukTuk } from '../models/index.js';
import { ConflictError, NotFoundError } from '../utils/apiResponse.js';

class DeviceService {
  async register(data) {
    const tuktuk = await TukTuk.findByPk(data.tukTukId);
    if (!tuktuk) throw new NotFoundError('Tuk-tuk not found');

    const existing = await Device.findOne({ where: { tukTukId: data.tukTukId } });
    if (existing) throw new ConflictError('Tuk-tuk already has a device registered');

    const apiKey = Device.generateApiKey();
    const apiKeyHash = Device.hashApiKey(apiKey);

    const device = await Device.create({
      deviceSerial: data.deviceSerial,
      imei: data.imei || null,
      manufacturer: data.manufacturer,
      tukTukId: data.tukTukId,
      apiKeyHash,
      isActive: true,
    });

    // Return API key ONLY on registration - never stored or shown again
    return { device, apiKey };
  }

  async list({ page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const { count, rows } = await Device.findAndCountAll({
      include: [{ model: TukTuk, as: 'tuktuk', attributes: ['id', 'registrationNumber'] }],
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });
    return { totalCount: count, items: rows };
  }

  async regenerateApiKey(deviceId) {
    const device = await Device.findByPk(deviceId);
    if (!device) throw new NotFoundError('Device not found');

    const newApiKey = Device.generateApiKey();
    device.apiKeyHash = Device.hashApiKey(newApiKey);
    await device.save();

    return { device, apiKey: newApiKey };
  }

  async deactivate(deviceId) {
    const device = await Device.findByPk(deviceId);
    if (!device) throw new NotFoundError('Device not found');
    device.isActive = false;
    await device.save();
    return device;
  }
}

export default new DeviceService();
