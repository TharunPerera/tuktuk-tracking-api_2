import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

export const VEHICLE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED',
  IMPOUNDED: 'IMPOUNDED',
};

const TukTuk = sequelize.define('TukTuk', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  registrationNumber: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    comment: 'Vehicle plate number e.g., WP CAB-1234',
  },
  chassisNumber: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  engineNumber: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  make: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'e.g., Bajaj, TVS',
  },
  model: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  manufactureYear: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  color: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  ownerName: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  ownerNic: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'National Identity Card number',
  },
  ownerPhone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  driverName: {
    type: DataTypes.STRING(150),
    allowNull: true,
  },
  driverLicense: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  // Administrative scope - which province/district this is registered to
  provinceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'provinces', key: 'id' },
  },
  districtId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'districts', key: 'id' },
  },
  // Operational status
  status: {
    type: DataTypes.ENUM(...Object.values(VEHICLE_STATUS)),
    defaultValue: VEHICLE_STATUS.ACTIVE,
  },
  registeredAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'tuktuks',
  timestamps: true,
  indexes: [
    { fields: ['registrationNumber'] },
    { fields: ['chassisNumber'] },
    { fields: ['provinceId'] },
    { fields: ['districtId'] },
    { fields: ['status'] },
  ],
});

export default TukTuk;
