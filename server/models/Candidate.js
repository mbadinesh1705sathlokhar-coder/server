const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Candidate = db.define('Candidate', {
    id:{
        type:DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    fullName: {
        type: DataTypes.STRING,
        allowNull: false   
    },
    age: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    location: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    expectedSalary: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    skills:{
        type: DataTypes.TEXT,
        allowNull: false,
    },
    experience:{
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    qualification:{
        type: DataTypes.STRING,
        allowNull: true,
    },
    source:{
        type: DataTypes.STRING,
        allowNull: true,
    },
    jobPosition:{
        type: DataTypes.STRING,
        allowNull: false,
    },
    status:{
        type: DataTypes.STRING,
        defaultValue: 'Applied'
    },
    remarks:{
        type: DataTypes.TEXT,
        allowNull: true,
    },
    resumeData:{
        type: DataTypes.TEXT('long'),
        allowNull: true,
    },
    resumeName:{
        type: DataTypes.STRING,
        allowNull: true,
    },
    isFavourite:{
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    createdById:{
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    createdByName:{
        type: DataTypes.STRING,
        allowNull: true,
    }

},{tableName: 'candidates', timestamps: true});

module.exports = Candidate;