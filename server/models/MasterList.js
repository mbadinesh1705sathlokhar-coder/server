const db = require('../config/db');
const { DataTypes } = require('sequelize');

const MasterList = db.define('MasterList', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    category: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true
    },
    data: {
        type: DataTypes.TEXT('long'),
        allowNull: false
    }
}, { tableName: 'master_lists', timestamps: true });

module.exports = MasterList;
