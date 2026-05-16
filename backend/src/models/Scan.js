const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Scan = sequelize.define('Scan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  country: {
    type: DataTypes.STRING,
    defaultValue: 'Unknown'
  },
  device: {
    type: DataTypes.JSON, // { type: '', os: '', browser: '' }
    allowNull: true
  },
  ip: {
    type: DataTypes.STRING
  },
  userAgent: {
    type: DataTypes.TEXT
  }
});

module.exports = Scan;
