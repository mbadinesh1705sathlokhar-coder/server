const express = require('express');
const router = express.Router();
const {
    getMasterLists,
    updateMasterListCategory
} = require('../controller/masterListController');
const { requireAnyPermission } = require('../middleware/authMiddleware');

router.get('/master-list', getMasterLists);
router.put(
    '/master-list/:category',
    requireAnyPermission([['addList', 'add'], ['addList', 'edit']]),
    updateMasterListCategory
);

module.exports = router;
