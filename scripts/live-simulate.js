/**
 * Live HTTP ping simulator - sends real HTTP requests to the API
 * Useful for demoing the device endpoint at viva
 *
 * Usage:
 *   node scripts/live-simulate.js [--api=http://localhost:3000] [--count=10] [--interval=5000]
 */

import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import axios from 'axios';

const args = process.argv.slice(2).reduce((acc, arg) => {
  const [k, v] = arg.replace(/^--/, '').split('=');
  acc[k] = v;
  return acc;
}, {});

const API_URL = args.api || process.env.API_URL || 'http://localhost:3000';
const COUNT = parseInt(args.count || '10', 10);
const INTERVAL = parseInt(args.interval || '5000', 10);

const KEYS_FILE = 'device-keys.json';

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

const main = async () => {
  if (!fs.existsSync(KEYS_FILE)) {
    log('❌ device-keys.json not found. Run npm run db:seed first.');
    process.exit(1);
  }

  const allKeys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8'));
  const devices = allKeys.slice(0, COUNT);

  log(`🎯 Target API: ${API_URL}`);
  log(`📡 Simulating ${devices.length} devices, every ${INTERVAL}ms`);

  // Each device gets its own moving position
  const positions = devices.map((d) => ({
    ...d,
    lat: 6.9271 + (Math.random() - 0.5) * 0.2,
    lng: 79.8612 + (Math.random() - 0.5) * 0.2,
    heading: Math.random() * 360,
  }));

  let iteration = 0;
  const tick = async () => {
    iteration++;
    log(`📍 Iteration ${iteration} - sending ${positions.length} pings`);

    const promises = positions.map(async (p) => {
      // Simulate movement
      const speed = 25 + Math.random() * 20;
      const distKm = (speed * INTERVAL) / 1000 / 3600;
      const rad = (p.heading * Math.PI) / 180;
      p.lat += (distKm / 111) * Math.cos(rad);
      p.lng += (distKm / (111 * Math.cos((p.lat * Math.PI) / 180))) * Math.sin(rad);
      p.heading = (p.heading + (Math.random() - 0.5) * 30 + 360) % 360;

      try {
        const res = await axios.post(
          `${API_URL}/api/v1/pings`,
          {
            latitude: parseFloat(p.lat.toFixed(7)),
            longitude: parseFloat(p.lng.toFixed(7)),
            speed,
            heading: p.heading,
            accuracy: 5 + Math.random() * 10,
            altitude: 50 + Math.random() * 100,
            recordedAt: new Date().toISOString(),
          },
          {
            headers: {
              'X-Device-Serial': p.deviceSerial,
              'X-Device-Key': p.apiKey,
            },
            timeout: 5000,
          }
        );
        return { reg: p.tuktukReg, status: res.status };
      } catch (err) {
        return {
          reg: p.tuktukReg,
          status: err.response?.status || 'ERROR',
          error: err.response?.data?.message || err.message,
        };
      }
    });

    const results = await Promise.all(promises);
    const success = results.filter((r) => r.status === 201).length;
    const failed = results.length - success;
    log(`   ✓ ${success} success, ✗ ${failed} failed`);

    if (failed > 0) {
      results.filter((r) => r.status !== 201).slice(0, 3).forEach((r) => {
        log(`   - ${r.reg}: ${r.status} - ${r.error}`);
      });
    }
  };

  await tick();
  setInterval(tick, INTERVAL);

  log('🔄 Running... Press Ctrl+C to stop.');
};

main();
