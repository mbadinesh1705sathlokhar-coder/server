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

const { requirePermission } = require('../middleware/authMiddleware');

router.get('/templates', getAllTemplates);
router.post('/templates', requirePermission('templates', 'add'), createTemplate);
router.get('/templates/:id', getTemplateById);
router.put('/templates/:id', requirePermission('templates', 'edit'), updateTemplate);
router.delete('/templates/:id', requirePermission('templates', 'edit'), deleteTemplate);

// Send Email route
router.post('/email/send', sendCandidateEmail);

module.exports = router;
