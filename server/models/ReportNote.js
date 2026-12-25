const db = require('../config/db');
const { DataTypes } = require('sequelize');

const ReportNote = db.define('ReportNote', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    note: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    createdById: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    createdByName: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, { tableName: 'report_notes', timestamps: true });

module.exports = ReportNote;
