const { Op } = require('sequelize');
const Employee = require('../models/Employee');
const { verifyPassword, signToken, sanitizeEmployee } = require('../utils/auth');

const login = async (req, res, next) => {
    try {
        const username = String(req.body.username || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required.'
            });
        }

        const employee = await Employee.findOne({
            where: {
                username: { [Op.like]: username }
            }
        });

        if (!employee || employee.username.toLowerCase() !== username || !verifyPassword(password, employee.password)) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password.'
            });
        }

        const user = sanitizeEmployee(employee);
        const token = signToken({ id: user.id, username: user.username, isAdmin: user.isAdmin });

        res.status(200).json({
            success: true,
            token,
            user
        });
    } catch (err) {
        next(err);
    }
};

const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
};

const updateProfilePicture = async (req, res, next) => {
    try {
        const employee = await Employee.findByPk(req.user.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Account not found.' });
        }

        const raw = req.body.profilePicture;
        if (raw === null || raw === undefined || String(raw).trim() === '') {
            await employee.update({ profilePicture: null });
        } else {
            const value = String(raw).trim();
            if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value)) {
                return res.status(400).json({ success: false, message: 'Invalid image format. Please upload PNG, JPG, or WEBP.' });
            }
            if (value.length > 3 * 1024 * 1024) {
                return res.status(400).json({ success: false, message: 'Image is too large. Please choose a smaller photo.' });
            }
            await employee.update({ profilePicture: value });
        }

        res.status(200).json({
            success: true,
            user: sanitizeEmployee(employee)
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    login,
    getMe,
    updateProfilePicture
};
