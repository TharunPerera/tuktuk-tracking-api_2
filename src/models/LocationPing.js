import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const LocationPing = sequelize.define('LocationPing', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  },
  tukTukId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'tuktuks', key: 'id' },
  },
  deviceId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'devices', key: 'id' },
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: false,
    validate: { min: -90, max: 90 },
  },
  longitude: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: false,
    validate: { min: -180, max: 180 },
  },
  altitude: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Altitude in meters',
  },
  speed: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Speed in km/h',
  },
  heading: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Heading in degrees (0-360)',
  },
  accuracy: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'GPS accuracy in meters',
  },
  recordedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: 'Timestamp from device',
  },
  receivedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: 'Timestamp received by server',
  },
  // Denormalised for fast filtering
  provinceId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  districtId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
}, {
  tableName: 'location_pings',
  timestamps: false,
  indexes: [
    { fields: ['tukTukId', 'recordedAt'] },
    { fields: ['recordedAt'] },
    { fields: ['provinceId', 'recordedAt'] },
    { fields: ['districtId', 'recordedAt'] },
  ],
});

export default LocationPing;
