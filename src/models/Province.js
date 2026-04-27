import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Province = sequelize.define('Province', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  code: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
    comment: 'Province code (e.g., WP, CP)',
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  nameSi: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Sinhala name',
  },
  nameTa: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Tamil name',
  },
  capital: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
}, {
  tableName: 'provinces',
  timestamps: true,
  indexes: [
    { fields: ['code'] },
  ],
});

export default Province;
