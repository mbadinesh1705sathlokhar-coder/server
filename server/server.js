require('dotenv').config();
const express = require("express");
const cors = require("cors");
const sequelize = require("./config/db");
const Candidate = require("./models/Candidate");
const EmailTemplate = require("./models/EmailTemplate");
const Interview = require("./models/Interview");
const notFoundMiddleware = require("./middleware/notFoundMiddleware");
const errorMiddleware = require("./middleware/errorMiddleware");
const candidateRoutes = require("./routes/candidateRoutes");
const templateRoutes = require("./routes/templateRoutes");
const interviewRoutes = require("./routes/interviewRoutes");
const whatsappRoutes = require("./routes/whatsappRoutes");
const reportRoutes = require("./routes/reportRoutes");
const todoRoutes = require("./routes/todoRoutes");
require("./models/WhatsAppMessage");
require("./models/Todo");

const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.use(candidateRoutes);
app.use(templateRoutes);
app.use(interviewRoutes);
app.use(whatsappRoutes);
app.use(reportRoutes);
app.use(todoRoutes);

// Not found middleware
app.use(notFoundMiddleware);
app.use(errorMiddleware);

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log("Database connected successfully");

        await sequelize.sync();
        // Add 'qualification' column to existing candidates table if missing
        const candidateCols = await sequelize.getQueryInterface().describeTable('candidates');
        if (!candidateCols.qualification) {
            await sequelize.getQueryInterface().addColumn('candidates', 'qualification', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Added 'qualification' column to candidates");
        }
        if (!candidateCols.isFavourite) {
            await sequelize.getQueryInterface().addColumn('candidates', 'isFavourite', {
                type: require('sequelize').DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            });
            console.log("Added 'isFavourite' column to candidates");
        }
        if (!candidateCols.source) {
            await sequelize.getQueryInterface().addColumn('candidates', 'source', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Added 'source' column to candidates");
        }
        // Add 'voiceCommand' column to existing todos table if missing
        const todoCols = await sequelize.getQueryInterface().describeTable('todos');
        if (!todoCols.voiceCommand) {
            await sequelize.getQueryInterface().addColumn('todos', 'voiceCommand', {
                type: require('sequelize').DataTypes.TEXT,
                allowNull: true
            });
            console.log("Added 'voiceCommand' column to todos");
        }
        if (!todoCols.voiceReply) {
            await sequelize.getQueryInterface().addColumn('todos', 'voiceReply', {
                type: require('sequelize').DataTypes.STRING(255),
                allowNull: true
            });
            console.log("Added 'voiceReply' column to todos");
        }
        if (!todoCols.alarmMode) {
            await sequelize.getQueryInterface().addColumn('todos', 'alarmMode', {
                type: require('sequelize').DataTypes.STRING(16),
                allowNull: false,
                defaultValue: 'once'
            });
            console.log("Added 'alarmMode' column to todos");
        }
        console.log("Database synchronized successfully");

        // Seed default templates if table is empty
        const standardClosing = `• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergies  E&C Global Limited`;

        const templateCount = await EmailTemplate.count();
        if (templateCount === 0) {
            await EmailTemplate.bulkCreate([
                {
                    position: 'Site Engineer',
                    templateName: 'Site Engineer Interview Invitation',
                    subject: 'Interview Invitation for Site Engineer Role - Sathlokhar Synergies E&C Global Limited',
                    description: 'Standard interview call letter for Site Engineer candidates',
                    content: `Dear {{candidateName}},

Thank you for your application for the Site Engineer position with Sathlokhar Synergies E&C Global Limited. We reviewed your profile and are pleased to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
${standardClosing}`
                },
                {
                    position: 'Telecaller',
                    templateName: 'Telecaller Interview Invitation',
                    subject: 'Interview Call: Telecaller Executive Role',
                    description: 'Interview invitation for Telecaller role',
                    content: `Dear {{candidateName}},

We are pleased to invite you for an interview for the Telecaller position.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
${standardClosing}`
                },
                {
                    position: 'Developer',
                    templateName: 'Developer Technical Interview',
                    subject: 'Interview Schedule for Developer Position',
                    description: 'Technical interview for developers',
                    content: `Dear {{candidateName}},

Thank you for applying for the Developer position. We would like to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
${standardClosing}`
                },
                {
                    position: 'Frontend Engineer',
                    templateName: 'Frontend Engineer Interview Invitation',
                    subject: 'Interview Invitation: Frontend Engineer Role',
                    description: 'Interview schedule for frontend engineers',
                    content: `Dear {{candidateName}},

Thank you for your interest in the Frontend Engineer role. We are pleased to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
${standardClosing}`
                }
            ]);
            console.log("Default email templates seeded successfully");
        } else {
            // Update any existing default templates that still use the old venue/signature
            const existingTemplates = await EmailTemplate.findAll();
            for (const tmpl of existingTemplates) {
                const body = tmpl.content || '';
                if (!body.includes('FUNCTIONAL OFFICE, 5171, 9th St')) {
                    const updated = body
                        .replace(/•\s*(?:Venue|Location):[^\n]*[\s\S]*$/i, standardClosing)
                        .replace(/\n\n(?:Please confirm your attendance|We look forward to meeting you|Best regards,|Warm regards,)[\s\S]*$/i, `\n${standardClosing}`);
                    if (updated !== body) {
                        await tmpl.update({ content: updated });
                    }
                }
            }
        }

        app.listen(process.env.PORT, () => {
            console.log(`Server is running on port ${process.env.PORT}`);
        });
    }
    catch (error) {
        console.error("Unable to connect to the database:", error);
    }
};

startServer();