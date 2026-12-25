const db = require('../config/db');
const { DataTypes } = require('sequelize');

const EmailTemplate = db.define('EmailTemplate', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    position: {
        type: DataTypes.STRING,
        allowNull: false
    },
    templateName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    subject: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    content: {
        type: DataTypes.TEXT('long'),
        allowNull: false
    },
    imageUrl: {
        type: DataTypes.TEXT('long'),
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
}, {
    tableName: 'email_templates',
    timestamps: true
});

module.exports = EmailTemplate;
