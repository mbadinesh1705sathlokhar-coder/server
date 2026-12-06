const Report = require('../models/Report');

const validate = (body) => {
    const description = (body.description || '').toString().trim();
    const count = Number(body.count);
    if (!description) return { error: 'Description is required' };
    if (!Number.isInteger(count) || count < 0) return { error: 'Count must be a whole number (0 or more)' };
    return { description, count };
};

const getAllReports = async (req, res) => {
    try {
        const reports = await Report.findAll({ order: [['createdAt', 'DESC']] });
        return res.status(200).json({ success: true, count: reports.length, data: reports });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to retrieve reports', error: error.message });
    }
};

const createReport = async (req, res) => {
    try {
        const v = validate(req.body);
        if (v.error) return res.status(400).json({ success: false, message: v.error });
        const report = await Report.create({ description: v.description, count: v.count });
        return res.status(201).json({ success: true, message: 'Report created', data: report });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to create report', error: error.message });
    }
};

const updateReport = async (req, res) => {
    try {
        const report = await Report.findByPk(req.params.id);
        if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
        const v = validate(req.body);
        if (v.error) return res.status(400).json({ success: false, message: v.error });
        await report.update({ description: v.description, count: v.count });
        return res.status(200).json({ success: true, message: 'Report updated', data: report });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to update report', error: error.message });
    }
};

const deleteReport = async (req, res) => {
    try {
        const report = await Report.findByPk(req.params.id);
        if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
        await report.destroy();
        return res.status(200).json({ success: true, message: 'Report deleted' });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to delete report', error: error.message });
    }
};

module.exports = { getAllReports, createReport, updateReport, deleteReport };
