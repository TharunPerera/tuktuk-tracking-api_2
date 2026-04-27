import sequelize from '../config/database.js';
import Province from './Province.js';
import District from './District.js';
import PoliceStation from './PoliceStation.js';
import User from './User.js';
import TukTuk from './TukTuk.js';
import Device from './Device.js';
import LocationPing from './LocationPing.js';
import RefreshToken from './RefreshToken.js';
import AuditLog from './AuditLog.js';

// Province <-> District (1:M)
Province.hasMany(District, { foreignKey: 'provinceId', as: 'districts' });
District.belongsTo(Province, { foreignKey: 'provinceId', as: 'province' });

// District <-> PoliceStation (1:M)
District.hasMany(PoliceStation, { foreignKey: 'districtId', as: 'stations' });
PoliceStation.belongsTo(District, { foreignKey: 'districtId', as: 'district' });

// User scope associations
User.belongsTo(Province, { foreignKey: 'provinceId', as: 'province' });
User.belongsTo(District, { foreignKey: 'districtId', as: 'district' });
User.belongsTo(PoliceStation, { foreignKey: 'stationId', as: 'station' });

// TukTuk associations
TukTuk.belongsTo(Province, { foreignKey: 'provinceId', as: 'province' });
TukTuk.belongsTo(District, { foreignKey: 'districtId', as: 'district' });
TukTuk.hasOne(Device, { foreignKey: 'tukTukId', as: 'device' });
TukTuk.hasMany(LocationPing, { foreignKey: 'tukTukId', as: 'pings' });

Device.belongsTo(TukTuk, { foreignKey: 'tukTukId', as: 'tuktuk' });

LocationPing.belongsTo(TukTuk, { foreignKey: 'tukTukId', as: 'tuktuk' });
LocationPing.belongsTo(Device, { foreignKey: 'deviceId', as: 'device' });

// Refresh token
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });

// Audit log
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export {
  sequelize,
  Province,
  District,
  PoliceStation,
  User,
  TukTuk,
  Device,
  LocationPing,
  RefreshToken,
  AuditLog,
};
