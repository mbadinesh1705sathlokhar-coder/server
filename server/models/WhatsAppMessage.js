const db = require('../config/db');
const { DataTypes } = require('sequelize');

const WhatsAppMessage = db.define('WhatsAppMessage', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    candidateId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    // Normalized digits only, with country code (e.g. 919876543210)
    phone: {
        type: DataTypes.STRING,
        allowNull: false
    },
    direction: {
        type: DataTypes.ENUM('in', 'out'),
        allowNull: false
    },
    body: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    waMessageId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'sent' // sent | delivered | read | failed | simulated | received
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: 'whatsapp_messages',
    timestamps: true,
    indexes: [{ fields: ['phone'] }]
});

module.exports = WhatsAppMessage;
