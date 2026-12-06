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
    }
}, { tableName: 'report_notes', timestamps: true });

module.exports = ReportNote;
