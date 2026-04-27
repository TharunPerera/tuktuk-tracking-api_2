import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const District = sequelize.define('District', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  code: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  provinceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'provinces',
      key: 'id',
    },
  },
}, {
  tableName: 'districts',
  timestamps: true,
  indexes: [
    { fields: ['code'] },
    { fields: ['provinceId'] },
  ],
});

export default District;
