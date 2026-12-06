const express = require('express');
const router = express.Router();
const {
    getContacts,
    getMessages,
    deleteChat,
    sendMessage,
    verifyWebhook,
    receiveWebhook
} = require('../controller/whatsappController');

router.get('/whatsapp/contacts', getContacts);
router.get('/whatsapp/messages/:phone', getMessages);
router.delete('/whatsapp/messages/:phone', deleteChat);
router.post('/whatsapp/send', sendMessage);
router.get('/whatsapp/webhook', verifyWebhook);
router.post('/whatsapp/webhook', receiveWebhook);

module.exports = router;
