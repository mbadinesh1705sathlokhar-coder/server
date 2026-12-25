const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Employee = db.define('Employee', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.STRING,
        allowNull: true
    },
    responsibility: {
        type: DataTypes.STRING,
        allowNull: true
    },
    access: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
            const raw = this.getDataValue('access');
            if (!raw) return {};
            try {
                return typeof raw === 'string' ? JSON.parse(raw) : raw;
            } catch {
                return {};
            }
        },
        set(val) {
            if (!val) {
                this.setDataValue('access', JSON.stringify({}));
            } else {
                this.setDataValue('access', typeof val === 'string' ? val : JSON.stringify(val));
            }
        }
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: true
    },
    profilePicture: {
        type: DataTypes.TEXT('long'),
        allowNull: true
    },
    joiningDate: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    priorExperience: {
        type: DataTypes.FLOAT,
        allowNull: false,
        defaultValue: 0
    },
    isAdmin: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    createdById: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    createdByName: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, { tableName: 'employees', timestamps: true });

module.exports = Employee;
