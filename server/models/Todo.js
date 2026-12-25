const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Todo = db.define('Todo', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'New'
    },
    alarmMode: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'once'
    },
    notifyDate: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    notifyTime: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    voiceCommand: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    voiceReply: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    createdById: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    createdByName: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, { tableName: 'todos', timestamps: true });

module.exports = Todo;
