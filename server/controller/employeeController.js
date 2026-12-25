const { Op } = require('sequelize');
const Employee = require('../models/Employee');
const {
    ADMIN_USERNAME,
    hashPassword,
    normalizeAccess,
    sanitizeEmployee,
    isOwnerOrAdmin,
    getOwnerStamp
} = require('../utils/auth');

const getAllEmployees = async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const searchClause = search
            ? {
                [Op.or]: [
                    { name: { [Op.like]: `%${search}%` } },
                    { role: { [Op.like]: `%${search}%` } },
                    { responsibility: { [Op.like]: `%${search}%` } },
                    { username: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { phone: { [Op.like]: `%${search}%` } }
                ]
            }
            : null;

        const ownerClause = req.user && !req.user.isAdmin
            ? {
                [Op.or]: [
                    { createdById: req.user.id },
                    { id: req.user.id }
                ]
            }
            : null;

        let where = {};
        if (searchClause && ownerClause) {
            where = { [Op.and]: [searchClause, ownerClause] };
        } else if (searchClause) {
            where = searchClause;
        } else if (ownerClause) {
            where = ownerClause;
        }

        const employees = await Employee.findAll({
            where,
            order: [['isAdmin', 'DESC'], ['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            count: employees.length,
            data: employees.map(sanitizeEmployee)
        });
    } catch (err) {
        next(err);
    }
};

const getEmployeeById = async (req, res, next) => {
    try {
        const employee = await Employee.findByPk(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }
        if (req.user && !req.user.isAdmin && employee.id !== req.user.id && !isOwnerOrAdmin(employee, req.user)) {
            return res.status(403).json({ success: false, message: 'You do not have access to this employee.' });
        }
        res.status(200).json({ success: true, data: sanitizeEmployee(employee) });
    } catch (err) {
        next(err);
    }
};

const createEmployee = async (req, res, next) => {
    try {
        const name = String(req.body.name || '').trim();
        const username = String(req.body.username || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        if (!name) {
            return res.status(400).json({ success: false, message: 'Employee name is required.' });
        }
        if (!username) {
            return res.status(400).json({ success: false, message: 'Username is required.' });
        }
        if (!password || password.length < 4) {
            return res.status(400).json({ success: false, message: 'Password is required (minimum 4 characters).' });
        }

        const existing = await Employee.findOne({ where: { username: { [Op.like]: username } } });
        if (existing && existing.username.toLowerCase() === username) {
            return res.status(409).json({ success: false, message: 'Username is already taken.' });
        }

        const isAdmin = Boolean(req.body.isAdmin) && Boolean(req.user?.isAdmin);
        const priorExp = Number(req.body.priorExperience);

        const employee = await Employee.create({
            name,
            role: req.body.role ? String(req.body.role).trim() : null,
            responsibility: req.body.responsibility ? String(req.body.responsibility).trim() : null,
            access: normalizeAccess(req.body.access, isAdmin),
            username,
            password: hashPassword(password),
            phone: req.body.phone ? String(req.body.phone).trim() : null,
            email: req.body.email ? String(req.body.email).trim() : null,
            joiningDate: req.body.joiningDate ? String(req.body.joiningDate).trim() : null,
            priorExperience: isNaN(priorExp) || priorExp < 0 ? 0 : priorExp,
            isAdmin,
            ...getOwnerStamp(req.user)
        });

        res.status(201).json({
            success: true,
            message: 'Employee created successfully.',
            data: sanitizeEmployee(employee)
        });
    } catch (err) {
        next(err);
    }
};

const bulkCreateEmployees = async (req, res, next) => {
    try {
        const rows = Array.isArray(req.body.employees) ? req.body.employees : [];
        if (rows.length === 0) {
            return res.status(400).json({ success: false, message: 'No employee rows provided.' });
        }

        const stamp = getOwnerStamp(req.user);
        const imported = [];
        const errors = [];

        for (let i = 0; i < rows.length; i++) {
            const raw = rows[i] || {};
            const rowNum = i + 2;
            const name = String(raw.name || '').trim();
            const username = String(raw.username || '').trim().toLowerCase();
            const password = String(raw.password || '');

            if (!name) {
                errors.push(`Row ${rowNum}: Name is required.`);
                continue;
            }
            if (!username) {
                errors.push(`Row ${rowNum} (${name}): Username is required.`);
                continue;
            }
            if (!password || password.length < 4) {
                errors.push(`Row ${rowNum} (${name}): Password is required (min 4 characters).`);
                continue;
            }

            const existing = await Employee.findOne({ where: { username: { [Op.like]: username } } });
            if (existing && existing.username.toLowerCase() === username) {
                errors.push(`Row ${rowNum} (${name}): Username "${username}" already exists.`);
                continue;
            }

            const isAdmin = Boolean(raw.isAdmin) && Boolean(req.user?.isAdmin);
            const priorExp = Number(raw.priorExperience);

            try {
                const created = await Employee.create({
                    name,
                    role: raw.role ? String(raw.role).trim() : null,
                    responsibility: raw.responsibility ? String(raw.responsibility).trim() : null,
                    access: normalizeAccess(raw.access, isAdmin),
                    username,
                    password: hashPassword(password),
                    phone: raw.phone ? String(raw.phone).trim() : null,
                    email: raw.email ? String(raw.email).trim() : null,
                    joiningDate: raw.joiningDate ? String(raw.joiningDate).trim() : null,
                    priorExperience: isNaN(priorExp) || priorExp < 0 ? 0 : priorExp,
                    isAdmin,
                    ...stamp
                });
                imported.push(sanitizeEmployee(created));
            } catch (rowErr) {
                errors.push(`Row ${rowNum} (${name}): ${rowErr?.message || 'Failed to save row.'}`);
            }
        }

        res.status(200).json({
            success: true,
            importedCount: imported.length,
            skippedCount: errors.length,
            errors,
            data: imported
        });
    } catch (err) {
        next(err);
    }
};

const updateEmployee = async (req, res, next) => {
    try {
        const employee = await Employee.findByPk(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        const isPrimaryAdmin = employee.username.toLowerCase() === ADMIN_USERNAME.toLowerCase();
        if (req.user && !req.user.isAdmin) {
            if (isPrimaryAdmin || employee.isAdmin) {
                return res.status(403).json({ success: false, message: 'Only admins can modify admin accounts.' });
            }
            if (employee.id === req.user.id) {
                return res.status(403).json({ success: false, message: 'You cannot edit your own account permissions. Ask an admin.' });
            }
            if (!isOwnerOrAdmin(employee, req.user)) {
                return res.status(403).json({ success: false, message: 'You can only edit employees that you added.' });
            }
        }
        const updates = {};

        if (Object.prototype.hasOwnProperty.call(req.body, 'name')) {
            const name = String(req.body.name || '').trim();
            if (!name) {
                return res.status(400).json({ success: false, message: 'Employee name cannot be empty.' });
            }
            updates.name = name;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'role')) {
            updates.role = req.body.role ? String(req.body.role).trim() : null;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'responsibility')) {
            updates.responsibility = req.body.responsibility ? String(req.body.responsibility).trim() : null;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'phone')) {
            updates.phone = req.body.phone ? String(req.body.phone).trim() : null;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'email')) {
            updates.email = req.body.email ? String(req.body.email).trim() : null;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'joiningDate')) {
            updates.joiningDate = req.body.joiningDate ? String(req.body.joiningDate).trim() : null;
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'priorExperience')) {
            const priorExp = Number(req.body.priorExperience);
            updates.priorExperience = isNaN(priorExp) || priorExp < 0 ? 0 : priorExp;
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'username') && !isPrimaryAdmin) {
            const username = String(req.body.username || '').trim().toLowerCase();
            if (!username) {
                return res.status(400).json({ success: false, message: 'Username cannot be empty.' });
            }
            if (username !== employee.username.toLowerCase()) {
                const existing = await Employee.findOne({ where: { username: { [Op.like]: username } } });
                if (existing && existing.id !== employee.id && existing.username.toLowerCase() === username) {
                    return res.status(409).json({ success: false, message: 'Username is already taken.' });
                }
                updates.username = username;
            }
        }

        if (req.body.password && String(req.body.password).length > 0) {
            if (String(req.body.password).length < 4) {
                return res.status(400).json({ success: false, message: 'Password must be at least 4 characters.' });
            }
            updates.password = hashPassword(String(req.body.password));
        }

        if (isPrimaryAdmin) {
            updates.isAdmin = true;
            updates.access = normalizeAccess(req.body.access, true);
        } else {
            const nextIsAdmin = Object.prototype.hasOwnProperty.call(req.body, 'isAdmin') && req.user?.isAdmin
                ? Boolean(req.body.isAdmin)
                : Boolean(employee.isAdmin);
            updates.isAdmin = nextIsAdmin;
            if (Object.prototype.hasOwnProperty.call(req.body, 'access')) {
                updates.access = normalizeAccess(req.body.access, nextIsAdmin);
            }
        }

        await employee.update(updates);
        res.status(200).json({
            success: true,
            message: 'Employee updated successfully.',
            data: sanitizeEmployee(employee)
        });
    } catch (err) {
        next(err);
    }
};

const deleteEmployee = async (req, res, next) => {
    try {
        const employee = await Employee.findByPk(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }
        if (employee.username.toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
            return res.status(400).json({ success: false, message: 'The primary admin account cannot be deleted.' });
        }
        if (req.user && req.user.id === employee.id) {
            return res.status(400).json({ success: false, message: 'You cannot delete your own logged-in account.' });
        }
        if (req.user && !req.user.isAdmin) {
            if (employee.isAdmin || !isOwnerOrAdmin(employee, req.user)) {
                return res.status(403).json({ success: false, message: 'You can only delete employees that you added.' });
            }
        }

        await employee.destroy();
        res.status(200).json({ success: true, message: 'Employee deleted successfully.' });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    bulkCreateEmployees,
    updateEmployee,
    deleteEmployee
};
