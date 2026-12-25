const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Interview = db.define('Interview', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    candidateId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    candidateName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    candidateEmail: {
        type: DataTypes.STRING,
        allowNull: true
    },
    position: {
        type: DataTypes.STRING,
        allowNull: false
    },
    platform: {
        type: DataTypes.ENUM('Microsoft Teams', 'Google Meet', 'Zoom', 'In-Person'),
        defaultValue: 'Microsoft Teams'
    },
    meetingLink: {
        type: DataTypes.STRING,
        allowNull: true
    },
    interviewDate: {
        type: DataTypes.STRING,
        allowNull: false
    },
    interviewTime: {
        type: DataTypes.STRING,
        allowNull: false
    },
    duration: {
        type: DataTypes.STRING,
        defaultValue: '45 mins'
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('Scheduled', 'Completed', 'Cancelled'),
        defaultValue: 'Scheduled'
    },
    createdById: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    createdByName: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'interviews',
    timestamps: true
});

module.exports = Interview;
