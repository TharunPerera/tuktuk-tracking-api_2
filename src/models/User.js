import { DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';
import sequelize from '../config/database.js';

export const USER_ROLES = {
  HQ_ADMIN: 'HQ_ADMIN',
  PROVINCIAL_ADMIN: 'PROVINCIAL_ADMIN',
  DISTRICT_ADMIN: 'DISTRICT_ADMIN',
  STATION_OFFICER: 'STATION_OFFICER',
};

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  badgeNumber: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  fullName: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  rank: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Police rank: IP, SI, PC etc.',
  },
  role: {
    type: DataTypes.ENUM(...Object.values(USER_ROLES)),
    allowNull: false,
    defaultValue: USER_ROLES.STATION_OFFICER,
  },
  // Scope-based access control
  provinceId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'provinces', key: 'id' },
  },
  districtId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'districts', key: 'id' },
  },
  stationId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'police_stations', key: 'id' },
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  lastLoginAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  failedLoginAttempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  lockedUntil: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'users',
  timestamps: true,
  indexes: [
    { fields: ['email'] },
    { fields: ['badgeNumber'] },
    { fields: ['role'] },
    { fields: ['provinceId'] },
    { fields: ['districtId'] },
    { fields: ['stationId'] },
  ],
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.password = await bcrypt.hash(user.password, 12);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 12);
      }
    },
  },
  defaultScope: {
    attributes: { exclude: ['password'] },
  },
  scopes: {
    withPassword: { attributes: {} },
  },
});

User.prototype.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

User.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

export default User;
