/**
 * Database seeder - populates master data and 200+ tuk-tuks
 * Run: npm run db:seed
 */

import {
  sequelize,
  Province,
  District,
  PoliceStation,
  User,
  TukTuk,
  Device,
} from '../models/index.js';
import { USER_ROLES } from '../models/User.js';
import { PROVINCES, DISTRICTS, DISTRICT_CENTRES } from './data/locations.js';
import { STATIONS } from './data/stations.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';

const TUKTUK_COUNT = 200;
const VEHICLE_MAKES = ['Bajaj', 'TVS', 'Piaggio', 'Mahindra'];
const VEHICLE_MODELS = ['RE', 'King', 'Ape', 'Alfa'];
const COLORS = ['Red', 'Yellow', 'Green', 'Blue', 'Black', 'White', 'Orange'];
const FIRST_NAMES = ['Kasun', 'Nimal', 'Sunil', 'Ranjith', 'Pradeep', 'Mahesh', 'Ajith', 'Lasantha', 'Chaminda', 'Saman', 'Rohan', 'Dilshan', 'Tharindu', 'Dinesh', 'Roshan'];
const LAST_NAMES = ['Perera', 'Silva', 'Fernando', 'De Silva', 'Jayasinghe', 'Bandara', 'Wickramasinghe', 'Rajapaksa', 'Senanayake', 'Gunawardena', 'Wijesinghe', 'Ratnayake'];

const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pad = (n, w) => String(n).padStart(w, '0');

const generateNIC = () => {
  const year = randInt(1970, 2000);
  return `${year}${pad(randInt(1, 365), 3)}${pad(randInt(0, 9999), 4)}V`;
};

const generatePhone = () => `07${randInt(0, 8)}${pad(randInt(0, 9999999), 7)}`;

const generateRegNumber = (provinceCode, idx) => {
  const letters = ['CAB', 'CAA', 'CAH', 'CAJ', 'CAK', 'BCD', 'BCE', 'BCF'];
  return `${provinceCode} ${random(letters)}-${pad(idx, 4)}`;
};

const seed = async () => {
  try {
    logger.info('🌱 Starting database seed...');

    // Sync schema
    logger.info('Syncing schema...');
    await sequelize.sync({ force: true });

    // ===== Provinces =====
    logger.info('Seeding provinces...');
    const provinceMap = new Map();
    for (const p of PROVINCES) {
      const created = await Province.create(p);
      provinceMap.set(p.code, created);
    }
    logger.info(`  ✓ ${PROVINCES.length} provinces created`);

    // ===== Districts =====
    logger.info('Seeding districts...');
    const districtMap = new Map();
    for (const d of DISTRICTS) {
      const province = provinceMap.get(d.provinceCode);
      const created = await District.create({
        code: d.code,
        name: d.name,
        provinceId: province.id,
      });
      districtMap.set(d.code, created);
    }
    logger.info(`  ✓ ${DISTRICTS.length} districts created`);

    // ===== Police Stations =====
    logger.info('Seeding police stations...');
    const stationMap = new Map();
    for (const s of STATIONS) {
      const district = districtMap.get(s.districtCode);
      const created = await PoliceStation.create({
        stationCode: s.code,
        name: s.name,
        districtId: district.id,
        latitude: s.lat,
        longitude: s.lng,
        phone: s.phone || null,
        isActive: true,
      });
      stationMap.set(s.code, created);
    }
    logger.info(`  ✓ ${STATIONS.length} police stations created`);

    // ===== Default Admin User =====
    logger.info('Creating default users...');
    const hqAdmin = await User.create({
      badgeNumber: 'HQ-0001',
      email: config.defaultAdmin.email,
      password: config.defaultAdmin.password,
      fullName: 'HQ System Administrator',
      rank: 'SP',
      role: USER_ROLES.HQ_ADMIN,
      isActive: true,
    });
    logger.info(`  ✓ HQ admin: ${hqAdmin.email}`);

    // Create one provincial admin per province
    let userIdx = 1;
    for (const p of PROVINCES) {
      const province = provinceMap.get(p.code);
      await User.create({
        badgeNumber: `PA-${p.code}-${pad(userIdx++, 3)}`,
        email: `provincial.${p.code.toLowerCase()}@police.lk`,
        password: 'Admin@123456',
        fullName: `${p.name} Provincial Admin`,
        rank: 'ASP',
        role: USER_ROLES.PROVINCIAL_ADMIN,
        provinceId: province.id,
        isActive: true,
      });
    }

    // Create one district admin per district
    for (const d of DISTRICTS) {
      const district = districtMap.get(d.code);
      await User.create({
        badgeNumber: `DA-${d.code}-${pad(userIdx++, 3)}`,
        email: `district.${d.code.toLowerCase()}@police.lk`,
        password: 'Admin@123456',
        fullName: `${d.name} District Admin`,
        rank: 'IP',
        role: USER_ROLES.DISTRICT_ADMIN,
        provinceId: district.provinceId,
        districtId: district.id,
        isActive: true,
      });
    }

    // Create station officers for first few stations
    for (const s of STATIONS.slice(0, 10)) {
      const station = stationMap.get(s.code);
      const district = await District.findByPk(station.districtId);
      await User.create({
        badgeNumber: `SO-${s.code}-${pad(userIdx++, 3)}`,
        email: `officer.${s.code.toLowerCase()}@police.lk`,
        password: 'Officer@123',
        fullName: `${s.name} Officer`,
        rank: 'SI',
        role: USER_ROLES.STATION_OFFICER,
        provinceId: district.provinceId,
        districtId: station.districtId,
        stationId: station.id,
        isActive: true,
      });
    }
    logger.info(`  ✓ ${userIdx - 1} police users created (1 HQ, 9 provincial, 25 district, 10 station officers)`);

    // ===== Tuk-Tuks =====
    logger.info(`Seeding ${TUKTUK_COUNT} tuk-tuks...`);
    const districts = Array.from(districtMap.values());
    const tuktukList = [];

    for (let i = 1; i <= TUKTUK_COUNT; i++) {
      const district = random(districts);
      const provinceCode = PROVINCES.find(
        (p) => provinceMap.get(p.code).id === district.provinceId
      ).code;

      const ownerFirst = random(FIRST_NAMES);
      const ownerLast = random(LAST_NAMES);
      const driverFirst = random(FIRST_NAMES);
      const driverLast = random(LAST_NAMES);

      const tuktuk = await TukTuk.create({
        registrationNumber: generateRegNumber(provinceCode, i),
        chassisNumber: `CH${pad(i, 8)}LK`,
        engineNumber: `EN${pad(i, 8)}LK`,
        make: random(VEHICLE_MAKES),
        model: random(VEHICLE_MODELS),
        manufactureYear: randInt(2010, 2024),
        color: random(COLORS),
        ownerName: `${ownerFirst} ${ownerLast}`,
        ownerNic: generateNIC(),
        ownerPhone: generatePhone(),
        driverName: `${driverFirst} ${driverLast}`,
        driverLicense: `B${pad(randInt(1000000, 9999999), 7)}`,
        provinceId: district.provinceId,
        districtId: district.id,
        status: i % 50 === 0 ? 'SUSPENDED' : 'ACTIVE',
      });
      tuktukList.push({ tuktuk, district });
    }
    logger.info(`  ✓ ${TUKTUK_COUNT} tuk-tuks created`);

    // ===== Devices =====
    logger.info('Registering GPS devices...');
    const deviceKeys = [];
    for (let i = 0; i < tuktukList.length; i++) {
      const { tuktuk } = tuktukList[i];
      const apiKey = Device.generateApiKey();
      const device = await Device.create({
        deviceSerial: `GPS-${pad(i + 1, 6)}`,
        imei: `35${pad(randInt(0, 999999999999999), 13)}`,
        manufacturer: random(['Teltonika', 'Concox', 'Queclink', 'GoSafe']),
        tukTukId: tuktuk.id,
        apiKeyHash: Device.hashApiKey(apiKey),
        isActive: true,
      });
      deviceKeys.push({
        deviceId: device.id,
        deviceSerial: device.deviceSerial,
        apiKey,
        tuktukReg: tuktuk.registrationNumber,
      });
    }
    logger.info(`  ✓ ${deviceKeys.length} devices registered`);

    // Save device keys for simulation script
    const fs = await import('fs');
    fs.writeFileSync(
      'device-keys.json',
      JSON.stringify(deviceKeys, null, 2)
    );
    logger.info('  ✓ Device keys saved to device-keys.json');

    logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    logger.info('✅ Seed complete!');
    logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    logger.info('Login as HQ admin:');
    logger.info(`  Email   : ${config.defaultAdmin.email}`);
    logger.info(`  Password: ${config.defaultAdmin.password}`);
    logger.info('Run: npm run simulate (to generate location pings)');
    logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error('Seed failed:', error);
    process.exit(1);
  }
};

seed();

export { DISTRICT_CENTRES };
