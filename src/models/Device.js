import { DataTypes } from 'sequelize';
import crypto from 'crypto';
import sequelize from '../config/database.js';

const Device = sequelize.define('Device', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  deviceSerial: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: 'GPS device serial number',
  },
  imei: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true,
  },
  apiKeyHash: {
    type: DataTypes.STRING(128),
    allowNull: false,
    comment: 'SHA-256 hash of the device API key',
  },
  tukTukId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    references: { model: 'tuktuks', key: 'id' },
  },
  manufacturer: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  installedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  lastSeenAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'devices',
  timestamps: true,
  indexes: [
    { fields: ['deviceSerial'] },
    { fields: ['imei'] },
    { fields: ['tukTukId'] },
    { fields: ['apiKeyHash'] },
  ],
});

// Helper: hash an API key
Device.hashApiKey = (apiKey) => {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
};

// Helper: generate a new API key
Device.generateApiKey = () => {
  return crypto.randomBytes(32).toString('hex');
};

export default Device;
