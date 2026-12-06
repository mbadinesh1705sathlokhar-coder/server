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

router.get('/reports', getAllReports);
router.post('/reports', createReport);
router.put('/reports/:id', updateReport);
router.delete('/reports/:id', deleteReport);

router.get('/report-notes', getAllNotes);
router.post('/report-notes', createNote);
router.put('/report-notes/:id', updateNote);
router.delete('/report-notes/:id', deleteNote);

module.exports = router;
