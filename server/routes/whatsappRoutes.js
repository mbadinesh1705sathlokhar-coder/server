const express = require('express');
const router = express.Router();
const {
    getContacts,
    getMessages,
    sendMessage,
    verifyWebhook,
    receiveWebhook
} = require('../controller/whatsappController');

router.get('/whatsapp/contacts', getContacts);
router.get('/whatsapp/messages/:phone', getMessages);
router.post('/whatsapp/send', sendMessage);
router.get('/whatsapp/webhook', verifyWebhook);
router.post('/whatsapp/webhook', receiveWebhook);

module.exports = router;
