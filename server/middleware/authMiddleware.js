const Employee = require('../models/Employee');
const { verifyToken, sanitizeEmployee } = require('../utils/auth');

const requireAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (!token) {
            return res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
        }

        const payload = verifyToken(token);
        if (!payload || !payload.id) {
            return res.status(401).json({ success: false, message: 'Session expired or invalid. Please sign in again.' });
        }

        const employee = await Employee.findByPk(payload.id);
        if (!employee) {
            return res.status(401).json({ success: false, message: 'Account no longer exists.' });
        }

        req.user = sanitizeEmployee(employee);
        next();
    } catch (err) {
        next(err);
    }
};

const requirePermission = (section, action) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Authentication required.' });
        }
        if (req.user.isAdmin) {
            return next();
        }
        const allowed = Boolean(req.user.access && req.user.access[section] && req.user.access[section][action]);
        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: `You do not have permission to ${action} in ${section}.`
            });
        }
        next();
    };
};

const requireAnyPermission = (checks) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Authentication required.' });
        }
        if (req.user.isAdmin) {
            return next();
        }
        const allowed = checks.some(([section, action]) =>
            Boolean(req.user.access && req.user.access[section] && req.user.access[section][action])
        );
        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to perform this action.'
            });
        }
        next();
    };
};

module.exports = {
    requireAuth,
    requirePermission,
    requireAnyPermission
};
