const express = require('express');
const router = express.Router();
const {
    getAllInterviews,
    scheduleInterview,
    updateInterview,
    deleteInterview
} = require('../controller/interviewController');

router.get('/interviews', getAllInterviews);
router.post('/interviews', scheduleInterview);
router.put('/interviews/:id', updateInterview);
router.delete('/interviews/:id', deleteInterview);

module.exports = router;
