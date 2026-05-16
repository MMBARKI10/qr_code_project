const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.JSON, // { fr: '', ar: '', en: '' }
    allowNull: false
  },
  description: {
    type: DataTypes.JSON,
    allowNull: false
  },
  usage: {
    type: DataTypes.JSON,
    allowNull: true
  },
  qualityEngagement: {
    type: DataTypes.JSON,
    allowNull: true
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  qrCodeId: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  }
});

module.exports = Product;
