import { LocationPing } from '../models/index.js';

class LocationService {
  /**
   * Record a single location ping from a device
   */
  async recordPing(device, tuktuk, pingData) {
    const ping = await LocationPing.create({
      tukTukId: tuktuk.id,
      deviceId: device.id,
      latitude: pingData.latitude,
      longitude: pingData.longitude,
      altitude: pingData.altitude,
      speed: pingData.speed,
      heading: pingData.heading,
      accuracy: pingData.accuracy,
      recordedAt: pingData.recordedAt,
      receivedAt: new Date(),
      provinceId: tuktuk.provinceId,
      districtId: tuktuk.districtId,
    });

    // Update device last seen
    device.lastSeenAt = new Date();
    await device.save();

    return ping;
  }

  /**
   * Record multiple pings (batch upload from device)
   */
  async recordBatch(device, tuktuk, pings) {
    const records = pings.map((p) => ({
      tukTukId: tuktuk.id,
      deviceId: device.id,
      latitude: p.latitude,
      longitude: p.longitude,
      altitude: p.altitude,
      speed: p.speed,
      heading: p.heading,
      accuracy: p.accuracy,
      recordedAt: p.recordedAt,
      receivedAt: new Date(),
      provinceId: tuktuk.provinceId,
      districtId: tuktuk.districtId,
    }));

    const created = await LocationPing.bulkCreate(records);

    device.lastSeenAt = new Date();
    await device.save();

    return created;
  }
}

export default new LocationService();
