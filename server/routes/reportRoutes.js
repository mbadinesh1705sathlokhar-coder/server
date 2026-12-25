const express = require('express');
const router = express.Router();
const {
    getAllReports,
    createReport,
    updateReport,
    deleteReport
} = require('../controller/reportController');
const {
    getAllNotes,
    createNote,
    updateNote,
    deleteNote
} = require('../controller/reportNoteController');

const { requirePermission } = require('../middleware/authMiddleware');

router.get('/reports', getAllReports);
router.post('/reports', requirePermission('report', 'add'), createReport);
router.put('/reports/:id', requirePermission('report', 'edit'), updateReport);
router.delete('/reports/:id', requirePermission('report', 'edit'), deleteReport);

router.get('/report-notes', getAllNotes);
router.post('/report-notes', requirePermission('report', 'add'), createNote);
router.put('/report-notes/:id', requirePermission('report', 'edit'), updateNote);
router.delete('/report-notes/:id', requirePermission('report', 'edit'), deleteNote);

module.exports = router;
