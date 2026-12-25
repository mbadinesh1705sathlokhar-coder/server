const Todo = require('../models/Todo');
const { isOwnerOrAdmin, getOwnerStamp } = require('../utils/auth');

const ALLOWED_STATUSES = ['New', 'Pending', 'Notify', 'Done'];
const ALLOWED_ALARM_MODES = ['once', 'loop'];

const getAllTodos = async (req, res, next) => {
    try {
        const where = req.user && !req.user.isAdmin ? { createdById: req.user.id } : {};
        const todos = await Todo.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
        res.status(200).json({ success: true, data: todos });
    } catch (err) {
        next(err);
    }
};

const createTodo = async (req, res, next) => {
    try {
        const description = (req.body.description || '').trim();
        const status = ALLOWED_STATUSES.includes(req.body.status) ? req.body.status : 'New';
        const alarmMode = ALLOWED_ALARM_MODES.includes(req.body.alarmMode) ? req.body.alarmMode : 'once';
        const notifyDate = alarmMode === 'loop'
            ? null
            : (req.body.notifyDate ? String(req.body.notifyDate).trim() : null);
        const notifyTime = req.body.notifyTime ? String(req.body.notifyTime).trim() : null;
        const voiceCommand = req.body.voiceCommand ? String(req.body.voiceCommand).trim() : null;
        const voiceReply = req.body.voiceReply ? String(req.body.voiceReply).trim() : null;

        if (!description) {
            return res.status(400).json({ success: false, message: 'Description is required.' });
        }

        const todo = await Todo.create({
            description,
            status,
            alarmMode,
            notifyDate: notifyDate || null,
            notifyTime: notifyTime || null,
            voiceCommand: voiceCommand || null,
            voiceReply: voiceReply || null,
            ...getOwnerStamp(req.user)
        });

        res.status(201).json({ success: true, data: todo });
    } catch (err) {
        next(err);
    }
};

const updateTodo = async (req, res, next) => {
    try {
        const todo = await Todo.findByPk(req.params.id);
        if (!todo) {
            return res.status(404).json({ success: false, message: 'To-Do item not found.' });
        }
        if (!isOwnerOrAdmin(todo, req.user)) {
            return res.status(403).json({ success: false, message: 'You can only modify your own tasks.' });
        }

        const updates = {};
        if (req.body.description !== undefined) {
            const desc = String(req.body.description).trim();
            if (!desc) {
                return res.status(400).json({ success: false, message: 'Description cannot be empty.' });
            }
            updates.description = desc;
        }
        if (req.body.status !== undefined) {
            if (!ALLOWED_STATUSES.includes(req.body.status)) {
                return res.status(400).json({ success: false, message: 'Invalid status.' });
            }
            updates.status = req.body.status;
        }
        if (req.body.alarmMode !== undefined) {
            if (!ALLOWED_ALARM_MODES.includes(req.body.alarmMode)) {
                return res.status(400).json({ success: false, message: 'Invalid alarm mode.' });
            }
            updates.alarmMode = req.body.alarmMode;
            if (req.body.alarmMode === 'loop') {
                updates.notifyDate = null;
            }
        }
        if (req.body.notifyDate !== undefined && updates.alarmMode !== 'loop') {
            updates.notifyDate = req.body.notifyDate ? String(req.body.notifyDate).trim() : null;
        }
        if (req.body.notifyTime !== undefined) {
            updates.notifyTime = req.body.notifyTime ? String(req.body.notifyTime).trim() : null;
        }
        if (req.body.voiceCommand !== undefined) {
            updates.voiceCommand = req.body.voiceCommand ? String(req.body.voiceCommand).trim() : null;
        }
        if (req.body.voiceReply !== undefined) {
            updates.voiceReply = req.body.voiceReply ? String(req.body.voiceReply).trim() : null;
        }

        await todo.update(updates);
        res.status(200).json({ success: true, data: todo });
    } catch (err) {
        next(err);
    }
};

const deleteTodo = async (req, res, next) => {
    try {
        const todo = await Todo.findByPk(req.params.id);
        if (!todo) {
            return res.status(404).json({ success: false, message: 'To-Do item not found.' });
        }
        if (!isOwnerOrAdmin(todo, req.user)) {
            return res.status(403).json({ success: false, message: 'You can only modify your own tasks.' });
        }
        await todo.destroy();
        res.status(200).json({ success: true, message: 'To-Do item deleted.' });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getAllTodos,
    createTodo,
    updateTodo,
    deleteTodo
};
