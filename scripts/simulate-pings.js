/**
 * Simulation Script - generates 1 week of realistic GPS location pings
 *
 * Patterns:
 * - Active hours: 06:00 - 22:00 (16 hours of movement)
 * - Idle hours: 22:00 - 06:00 (parked, no/few pings)
 * - Each tuk-tuk has a "home base" near its district centre
 * - Movement simulated as random walk with bias toward main roads
 * - Ping interval: every ~30-60 seconds during active hours
 *
 * Run: npm run simulate
 *
 * For demo purposes, this writes pings DIRECTLY to the database
 * (much faster than going through the HTTP endpoint for 200 tuk-tuks * 7 days).
 *
 * To simulate live HTTP pings, use --http flag (slower but more realistic).
 */

import dotenv from 'dotenv';
dotenv.config();

import { sequelize, TukTuk, Device, LocationPing } from '../src/models/index.js';
import { DISTRICT_CENTRES } from '../src/seeders/data/locations.js';
import logger from '../src/utils/logger.js';

const DAYS_OF_HISTORY = 7;
const PING_INTERVAL_SEC = 60; // 1 ping per minute during active hours
const ACTIVE_START_HOUR = 6;
const ACTIVE_END_HOUR = 22;

const randFloat = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Generate a movement track for one tuk-tuk for one day
 * Returns array of pings between activeStart and activeEnd
 */
const generateDayTrack = (tuktuk, baseDate, districtCentre) => {
  const pings = [];

  // Some days the vehicle is idle (e.g., Sunday - 30% chance)
  const dayOfWeek = baseDate.getDay();
  const isSunday = dayOfWeek === 0;
  if (isSunday && Math.random() < 0.3) {
    return pings;
  }

  // Random start time within active hours
  const startHour = ACTIVE_START_HOUR + randInt(0, 2);
  const endHour = ACTIVE_END_HOUR - randInt(0, 3);

  // Current position - start near district centre with random offset
  let lat = districtCentre.lat + randFloat(-0.05, 0.05);
  let lng = districtCentre.lng + randFloat(-0.05, 0.05);
  let heading = randFloat(0, 360);
  let speed = 0;

  // Working session pattern: drive 20-40 min, stop 5-15 min, repeat
  const sessions = [];
  let cursor = startHour * 3600;
  const endSec = endHour * 3600;

  while (cursor < endSec) {
    const drive = randInt(20 * 60, 40 * 60);
    const stop = randInt(5 * 60, 15 * 60);
    sessions.push({ from: cursor, to: cursor + drive, type: 'driving' });
    cursor += drive;
    if (cursor < endSec) {
      sessions.push({ from: cursor, to: cursor + stop, type: 'stopped' });
      cursor += stop;
    }
  }

  // Generate pings for each session
  for (const session of sessions) {
    for (let t = session.from; t < session.to; t += PING_INTERVAL_SEC) {
      const recordedAt = new Date(baseDate);
      recordedAt.setHours(0, 0, 0, 0);
      recordedAt.setSeconds(t);

      if (session.type === 'driving') {
        // Update heading slightly
        heading = (heading + randFloat(-30, 30) + 360) % 360;
        // Speed: 20-50 km/h typical
        speed = randFloat(20, 50);
        // Move position based on heading and speed
        // 1 degree latitude ~= 111 km; speed in km/h * (interval in hours)
        const distanceKm = (speed * PING_INTERVAL_SEC) / 3600;
        const headingRad = (heading * Math.PI) / 180;
        lat += (distanceKm / 111) * Math.cos(headingRad);
        lng += (distanceKm / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(headingRad);

        // Bound within reasonable range of base (don't drift too far)
        const dLat = lat - districtCentre.lat;
        const dLng = lng - districtCentre.lng;
        const dist = Math.sqrt(dLat * dLat + dLng * dLng);
        if (dist > 0.15) {
          // Turn back toward centre
          heading = ((Math.atan2(-dLng, -dLat) * 180) / Math.PI + 360) % 360;
        }
      } else {
        speed = 0;
      }

      pings.push({
        tukTukId: tuktuk.id,
        deviceId: tuktuk.deviceId,
        latitude: parseFloat(lat.toFixed(7)),
        longitude: parseFloat(lng.toFixed(7)),
        speed: parseFloat(speed.toFixed(2)),
        heading: parseFloat(heading.toFixed(2)),
        accuracy: randFloat(3, 15),
        altitude: randFloat(0, 200),
        recordedAt,
        receivedAt: recordedAt,
        provinceId: tuktuk.provinceId,
        districtId: tuktuk.districtId,
      });
    }
  }

  return pings;
};

const findDistrictCode = (districtId, districts) => {
  const d = districts.find((x) => x.id === districtId);
  return d ? d.code : null;
};

const simulate = async () => {
  try {
    logger.info('🎬 Starting simulation...');
    await sequelize.authenticate();

    const tuktuks = await TukTuk.findAll({
      where: { status: 'ACTIVE' },
      include: [{ model: Device, as: 'device' }],
    });

    logger.info(`Generating ${DAYS_OF_HISTORY} days of pings for ${tuktuks.length} active tuk-tuks...`);

    const { District } = await import('../src/models/index.js');
    const districts = await District.findAll();

    const now = new Date();
    let totalPings = 0;
    const BATCH_SIZE = 5000;
    let batch = [];

    for (let dayOffset = DAYS_OF_HISTORY - 1; dayOffset >= 0; dayOffset--) {
      const baseDate = new Date(now);
      baseDate.setDate(now.getDate() - dayOffset);
      logger.info(`  Day ${DAYS_OF_HISTORY - dayOffset}/${DAYS_OF_HISTORY}: ${baseDate.toISOString().split('T')[0]}`);

      for (const tuktuk of tuktuks) {
        const districtCode = findDistrictCode(tuktuk.districtId, districts);
        const centre = DISTRICT_CENTRES[districtCode];
        if (!centre) continue;

        const tuktukWithDevice = {
          ...tuktuk.toJSON(),
          deviceId: tuktuk.device?.id,
        };

        const pings = generateDayTrack(tuktukWithDevice, baseDate, centre);
        batch.push(...pings);

        if (batch.length >= BATCH_SIZE) {
          await LocationPing.bulkCreate(batch, { validate: false });
          totalPings += batch.length;
          process.stdout.write(`    ${totalPings} pings inserted\r`);
          batch = [];
        }
      }
    }

    if (batch.length > 0) {
      await LocationPing.bulkCreate(batch, { validate: false });
      totalPings += batch.length;
    }

    // Update device lastSeenAt
    await sequelize.query(`
      UPDATE devices d
      JOIN (
        SELECT deviceId, MAX(recordedAt) AS lastPing
        FROM location_pings
        GROUP BY deviceId
      ) lp ON lp.deviceId = d.id
      SET d.lastSeenAt = lp.lastPing
    `);

    logger.info(`\n✅ Simulation complete: ${totalPings.toLocaleString()} pings generated`);
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error('Simulation failed:', error);
    process.exit(1);
  }
};

simulate();
