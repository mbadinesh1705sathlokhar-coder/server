const express = require('express');
const router = express.Router();
const {
    getAllInterviews,
    scheduleInterview,
    updateInterview,
    deleteInterview
} = require('../controller/interviewController');

const { requirePermission, requireAnyPermission } = require('../middleware/authMiddleware');

router.get('/interviews', getAllInterviews);
router.post('/interviews', requireAnyPermission([['interviews', 'add'], ['candidates', 'edit']]), scheduleInterview);
router.put('/interviews/:id', requirePermission('interviews', 'edit'), updateInterview);
router.delete('/interviews/:id', requirePermission('interviews', 'edit'), deleteInterview);

module.exports = router;
