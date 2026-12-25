const express = require('express');
const router = express.Router();
const { login, getMe, updateProfilePicture } = require('../controller/authController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/auth/login', login);
router.get('/auth/me', requireAuth, getMe);
router.put('/auth/profile-picture', requireAuth, updateProfilePicture);

module.exports = router;
