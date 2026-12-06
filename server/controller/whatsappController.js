const { Op } = require('sequelize');
const Candidate = require('../models/Candidate');
const WhatsAppMessage = require('../models/WhatsAppMessage');

// Normalize to digits with country code. 10-digit numbers get India's 91.
const normalizePhone = (raw) => {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.length === 10) digits = '91' + digits;
    if (digits.length === 11 && digits.startsWith('0')) digits = '91' + digits.slice(1);
    return digits;
};

const findCandidateByPhone = async (phone) => {
    const candidates = await Candidate.findAll({ attributes: ['id', 'fullName', 'phone', 'jobPosition', 'status'] });
    return candidates.find(c => normalizePhone(c.phone) === phone) || null;
};

// GET /whatsapp/contacts
const getContacts = async (req, res, next) => {
    try {
        const [candidates, messages] = await Promise.all([
            Candidate.findAll({ attributes: ['id', 'fullName', 'phone', 'jobPosition', 'status'], order: [['fullName', 'ASC']] }),
            WhatsAppMessage.findAll({ order: [['createdAt', 'DESC']] })
        ]);

        const byPhone = new Map();
        for (const m of messages) {
            let entry = byPhone.get(m.phone);
            if (!entry) {
                entry = { phone: m.phone, lastMessage: m.body, lastDirection: m.direction, lastAt: m.createdAt, unread: 0 };
                byPhone.set(m.phone, entry);
            }
            if (m.direction === 'in' && !m.isRead) entry.unread++;
        }

        const contacts = [];
        const used = new Set();
        for (const c of candidates) {
            const phone = normalizePhone(c.phone);
            if (!phone) continue;
            used.add(phone);
            const info = byPhone.get(phone);
            contacts.push({
                phone,
                displayPhone: c.phone,
                name: c.fullName,
                candidateId: c.id,
                jobPosition: c.jobPosition,
                candidateStatus: c.status,
                lastMessage: info ? info.lastMessage : null,
                lastDirection: info ? info.lastDirection : null,
                lastAt: info ? info.lastAt : null,
                unread: info ? info.unread : 0
            });
        }
        // Numbers that messaged us but aren't candidates
        for (const [phone, info] of byPhone) {
            if (used.has(phone)) continue;
            contacts.push({
                phone, displayPhone: '+' + phone, name: '+' + phone, candidateId: null,
                jobPosition: null, candidateStatus: null,
                lastMessage: info.lastMessage, lastDirection: info.lastDirection,
                lastAt: info.lastAt, unread: info.unread
            });
        }

        // Contacts with history first (most recent on top), then the rest alphabetically
        contacts.sort((a, b) => {
            if (a.lastAt && b.lastAt) return new Date(b.lastAt) - new Date(a.lastAt);
            if (a.lastAt) return -1;
            if (b.lastAt) return 1;
            return a.name.localeCompare(b.name);
        });

        res.status(200).json({ success: true, total: contacts.length, data: contacts });
    } catch (err) {
        next(err);
    }
};

// GET /whatsapp/messages/:phone  (also marks incoming as read)
const getMessages = async (req, res, next) => {
    try {
        const phone = normalizePhone(req.params.phone);
        const messages = await WhatsAppMessage.findAll({ where: { phone }, order: [['createdAt', 'ASC']] });
        await WhatsAppMessage.update({ isRead: true }, { where: { phone, direction: 'in', isRead: false } });
        res.status(200).json({ success: true, data: messages });
    } catch (err) {
        next(err);
    }
};

// DELETE /whatsapp/messages/:phone  (deletes all chat history for a phone number)
const deleteChat = async (req, res, next) => {
    try {
        const phone = normalizePhone(req.params.phone);
        if (!phone) {
            return res.status(400).json({ success: false, message: 'A valid phone number is required' });
        }
        const deleted = await WhatsAppMessage.destroy({ where: { phone } });
        res.status(200).json({ success: true, deleted, message: 'Chat deleted' });
    } catch (err) {
        next(err);
    }
};

// POST /whatsapp/send  { phone, message }
const sendMessage = async (req, res, next) => {
    try {
        const phone = normalizePhone(req.body.phone);
        const text = (req.body.message || '').trim();
        if (!phone || phone.length < 11) {
            return res.status(400).json({ success: false, message: 'A valid phone number is required' });
        }
        if (!text) {
            return res.status(400).json({ success: false, message: 'Message cannot be empty' });
        }

        const candidate = await findCandidateByPhone(phone);
        const token = process.env.WHATSAPP_TOKEN;
        const phoneId = process.env.WHATSAPP_PHONE_ID;
        const isReal = token && phoneId && !token.includes('your_');

        let status = 'simulated';
        let waMessageId = null;

        if (isReal) {
            const resp = await fetch(`https://graph.facebook.com/v25.0/${phoneId}/messages`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: phone,
                    type: 'text',
                    text: { body: text, preview_url: true }
                })
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                console.error('[WHATSAPP ERROR]', JSON.stringify(data));
                return res.status(502).json({
                    success: false,
                    message: `WhatsApp rejected the message: ${data.error?.message || resp.statusText}`
                });
            }
            status = 'sent';
            waMessageId = data.messages?.[0]?.id || null;
        } else {
            console.log(`[WHATSAPP SIMULATION] To ${phone}: ${text}`);
        }

        const saved = await WhatsAppMessage.create({
            candidateId: candidate ? candidate.id : null,
            phone, direction: 'out', body: text, waMessageId, status, isRead: true
        });

        res.status(201).json({
            success: true,
            simulated: !isReal,
            message: isReal ? 'Message sent' : '[Simulation Mode] Saved, but not delivered. Set WHATSAPP_TOKEN and WHATSAPP_PHONE_ID in server/.env.',
            data: saved
        });
    } catch (err) {
        next(err);
    }
};

// GET /whatsapp/webhook  (Meta verification handshake)
const verifyWebhook = (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    if (mode === 'subscribe' && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        return res.status(200).send(req.query['hub.challenge']);
    }
    res.sendStatus(403);
};

// POST /whatsapp/webhook  (incoming messages + delivery status updates)
const receiveWebhook = async (req, res) => {
    try {
        const entries = req.body?.entry || [];
        for (const entry of entries) {
            for (const change of entry.changes || []) {
                const value = change.value || {};

                for (const msg of value.messages || []) {
                    const phone = normalizePhone(msg.from);
                    const body = msg.type === 'text' ? msg.text?.body : `[${msg.type} message]`;
                    const candidate = await findCandidateByPhone(phone);
                    await WhatsAppMessage.create({
                        candidateId: candidate ? candidate.id : null,
                        phone, direction: 'in', body: body || '', waMessageId: msg.id,
                        status: 'received', isRead: false
                    });
                }

                for (const st of value.statuses || []) {
                    if (st.id) {
                        await WhatsAppMessage.update({ status: st.status }, { where: { waMessageId: st.id } });
                    }
                }
            }
        }
    } catch (err) {
        console.error('[WHATSAPP WEBHOOK ERROR]', err);
    }
    // Always 200 so Meta doesn't retry endlessly
    res.sendStatus(200);
};

module.exports = { getContacts, getMessages, deleteChat, sendMessage, verifyWebhook, receiveWebhook, normalizePhone };
