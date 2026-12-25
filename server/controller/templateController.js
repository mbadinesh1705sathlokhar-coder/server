const EmailTemplate = require('../models/EmailTemplate');
const nodemailer = require('nodemailer');
const { isOwnerOrAdmin, getOwnerStamp, stripOwnerFields } = require('../utils/auth');

// 1. Get all templates (with optional position filter)
const getAllTemplates = async (req, res, next) => {
    try {
        const { position } = req.query;
        const whereClause = {};

        if (position && position.trim()) {
            whereClause.position = position.trim();
        }
        if (req.user && !req.user.isAdmin) {
            whereClause.createdById = req.user.id;
        }

        const templates = await EmailTemplate.findAll({
            where: whereClause,
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            total: templates.length,
            data: templates
        });
    } catch (err) {
        next(err);
    }
};

// 2. Get single template by ID
const getTemplateById = async (req, res, next) => {
    try {
        const template = await EmailTemplate.findByPk(req.params.id);
        if (!template) {
            return res.status(404).json({ success: false, message: 'Template not found' });
        }
        if (!isOwnerOrAdmin(template, req.user)) {
            return res.status(403).json({ success: false, message: 'You do not have permission to access this template.' });
        }
        res.status(200).json({ success: true, data: template });
    } catch (err) {
        next(err);
    }
};

// 3. Create new template
const createTemplate = async (req, res, next) => {
    try {
        const { position, templateName, subject, description, content, imageUrl } = req.body;

        if (!position || !position.trim()) {
            return res.status(400).json({ success: false, message: 'Job position is required' });
        }
        if (!templateName || !templateName.trim()) {
            return res.status(400).json({ success: false, message: 'Template name is required' });
        }
        if (!subject || !subject.trim()) {
            return res.status(400).json({ success: false, message: 'Email subject is required' });
        }
        if (!content || !content.trim()) {
            return res.status(400).json({ success: false, message: 'Email content is required' });
        }

        const template = await EmailTemplate.create({
            position: position.trim(),
            templateName: templateName.trim(),
            subject: subject.trim(),
            description: description ? description.trim() : null,
            content: content.trim(),
            imageUrl: imageUrl || null,
            ...getOwnerStamp(req.user)
        });

        res.status(201).json({
            success: true,
            message: 'Template created successfully',
            data: template
        });
    } catch (err) {
        next(err);
    }
};

// 4. Update template
const updateTemplate = async (req, res, next) => {
    try {
        const template = await EmailTemplate.findByPk(req.params.id);
        if (!template) {
            return res.status(404).json({ success: false, message: 'Template not found' });
        }
        if (!isOwnerOrAdmin(template, req.user)) {
            return res.status(403).json({ success: false, message: 'You do not have permission to access this template.' });
        }

        await template.update(stripOwnerFields({ ...req.body }));

        res.status(200).json({
            success: true,
            message: 'Template updated successfully',
            data: template
        });
    } catch (err) {
        next(err);
    }
};

// 5. Delete template
const deleteTemplate = async (req, res, next) => {
    try {
        const template = await EmailTemplate.findByPk(req.params.id);
        if (!template) {
            return res.status(404).json({ success: false, message: 'Template not found' });
        }
        if (!isOwnerOrAdmin(template, req.user)) {
            return res.status(403).json({ success: false, message: 'You do not have permission to access this template.' });
        }

        await template.destroy();
        res.status(200).json({ success: true, message: 'Template deleted successfully' });
    } catch (err) {
        next(err);
    }
};

// 6. Send Email to candidate
const sendCandidateEmail = async (req, res, next) => {
    try {
        const { toEmail, candidateName, subject, content, imageUrl, position } = req.body;

        if (!toEmail || !toEmail.trim()) {
            return res.status(400).json({ success: false, message: 'Recipient email is required' });
        }
        if (!subject || !subject.trim()) {
            return res.status(400).json({ success: false, message: 'Email subject is required' });
        }
        if (!content || !content.trim()) {
            return res.status(400).json({ success: false, message: 'Email content is required' });
        }

        // Resolve image source and build inline attachments
        // Gmail clips emails whose HTML exceeds 102KB and blocks raw data:image in img tags.
        // Converting base64 to CID (Content-ID) inline attachments keeps HTML under 2KB and renders perfectly.
        const attachments = [];
        let imageSrc = imageUrl;

        if (imageUrl && typeof imageUrl === 'string') {
            if (/^data:image\/[\w.+-]+;base64,/i.test(imageUrl)) {
                const matches = imageUrl.match(/^data:(image\/[\w.+-]+);base64,(.*)$/is);
                if (matches && matches.length === 3) {
                    const contentType = matches[1];
                    const base64Data = matches[2].replace(/\s/g, '');
                    const extension = (contentType.split('/')[1] || 'png').replace('jpeg', 'jpg');
                    const cid = `banner_${Date.now()}@sathlokhar`;

                    attachments.push({
                        filename: `banner.${extension}`,
                        content: Buffer.from(base64Data, 'base64'),
                        contentType: contentType,
                        cid: cid,
                        contentDisposition: 'inline'
                    });

                    imageSrc = `cid:${cid}`;
                }
            } else if (imageUrl.startsWith('/')) {
                imageSrc = `${req.protocol}://${req.get('host')}${imageUrl}`;
            }
        }

        // Build HTML email layout with header banner if image provided
        let htmlBody = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; color: #1e293b;">
        `;

        if (imageSrc) {
            htmlBody += `
                <div style="width: 100%; max-height: 240px; overflow: hidden; background-color: #f1f5f9; text-align: center;">
                    <img src="${imageSrc}" alt="${position || 'Recruitment'}" style="width: 100%; height: auto; max-height: 240px; object-fit: cover; display: block;" />
                </div>
            `;
        }


        htmlBody += `
                <div style="padding: 24px; line-height: 1.6;">
                    ${content.replace(/\n/g, '<br/>')}
                </div>
                <div style="padding: 16px 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center;">
                    <p style="margin: 0;">Sent via Sathlokhar Synergys E&amp;C Global Limited</p>
                </div>
            </div>
        `;

        // Check if real SMTP credentials are provided in .env
        const emailUser = process.env.EMAIL_USER;
        const emailPass = process.env.EMAIL_PASS;

        const isRealConfig = emailUser && emailPass && !emailPass.includes('paste_your_16_digit_app_password');

        if (isRealConfig) {
            try {
                const transporter = nodemailer.createTransport({
                    service: 'gmail',
                    auth: {
                        user: emailUser,
                        pass: emailPass
                    }
                });

                await transporter.sendMail({
                    from: `"Sathlokhar Synergys E&C Global Limited" <${emailUser}>`,
                    to: toEmail,
                    subject: subject,
                    html: htmlBody,
                    attachments
                });

                console.log(`[EMAIL DISPATCHED] Real email sent to ${toEmail}`);

                return res.status(200).json({
                    success: true,
                    simulated: false,
                    message: `Email successfully sent to ${candidateName ? candidateName + ' (' + toEmail + ')' : toEmail}!`,
                    data: {
                        to: toEmail,
                        subject,
                        sentAt: new Date().toISOString()
                    }
                });
            } catch (smtpErr) {
                console.error('[EMAIL ERROR] Failed to dispatch real email:', smtpErr);
                return res.status(500).json({
                    success: false,
                    message: `Failed to deliver email: ${smtpErr.message || 'SMTP Authentication error'}. Please verify your Gmail address and 16-character App Password in .env.`
                });
            }
        } else {
            // Simulated delivery log
            console.log(`=======================================================`);
            console.log(`[EMAIL SENT (SIMULATION)]: To: ${toEmail} (${candidateName || 'Candidate'})`);
            console.log(`Position: ${position || 'General'}`);
            console.log(`Subject: ${subject}`);
            console.log(`Banner Image: ${imageUrl ? 'Attached (Base64/URL)' : 'None'}`);
            console.log(`[NOTE] EMAIL_PASS is not yet set in .env. No real email was sent.`);
            console.log(`=======================================================`);

            return res.status(200).json({
                success: true,
                simulated: true,
                message: `[Simulation Mode] Real email was not dispatched. Please replace EMAIL_PASS in server/.env with your Google 16-character App Password.`,
                data: {
                    to: toEmail,
                    subject,
                    sentAt: new Date().toISOString()
                }
            });
        }
    } catch (err) {
        console.error('Error sending email:', err);
        next(err);
    }
};

module.exports = {
    getAllTemplates,
    getTemplateById,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    sendCandidateEmail
};
