const ReportNote = require('../models/ReportNote');
const { isOwnerOrAdmin, getOwnerStamp } = require('../utils/auth');

const getText = (body) => (body.note || '').toString().trim();

const getAllNotes = async (req, res) => {
    try {
        const where = req.user && !req.user.isAdmin ? { createdById: req.user.id } : {};
        const notes = await ReportNote.findAll({ where, order: [['createdAt', 'ASC']] });
        return res.status(200).json({ success: true, count: notes.length, data: notes });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to retrieve notes', error: error.message });
    }
};

const createNote = async (req, res) => {
    try {
        const note = getText(req.body);
        if (!note) return res.status(400).json({ success: false, message: 'Note is required' });
        const created = await ReportNote.create({ note, ...getOwnerStamp(req.user) });
        return res.status(201).json({ success: true, message: 'Note created', data: created });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to create note', error: error.message });
    }
};

const updateNote = async (req, res) => {
    try {
        const row = await ReportNote.findByPk(req.params.id);
        if (!row) return res.status(404).json({ success: false, message: 'Note not found' });
        if (!isOwnerOrAdmin(row, req.user)) return res.status(403).json({ success: false, message: 'You can only modify your own notes.' });
        const note = getText(req.body);
        if (!note) return res.status(400).json({ success: false, message: 'Note is required' });
        await row.update({ note });
        return res.status(200).json({ success: true, message: 'Note updated', data: row });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to update note', error: error.message });
    }
};

const deleteNote = async (req, res) => {
    try {
        const row = await ReportNote.findByPk(req.params.id);
        if (!row) return res.status(404).json({ success: false, message: 'Note not found' });
        if (!isOwnerOrAdmin(row, req.user)) return res.status(403).json({ success: false, message: 'You can only modify your own notes.' });
        await row.destroy();
        return res.status(200).json({ success: true, message: 'Note deleted' });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to delete note', error: error.message });
    }
};

module.exports = { getAllNotes, createNote, updateNote, deleteNote };
