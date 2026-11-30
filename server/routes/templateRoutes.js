const express = require('express');
const router = express.Router();

const {
    getAllTemplates,
    getTemplateById,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    sendCandidateEmail
} = require('../controller/templateController');

router.get('/templates', getAllTemplates);
router.post('/templates', createTemplate);
router.get('/templates/:id', getTemplateById);
router.put('/templates/:id', updateTemplate);
router.delete('/templates/:id', deleteTemplate);

// Send Email route
router.post('/email/send', sendCandidateEmail);

module.exports = router;
