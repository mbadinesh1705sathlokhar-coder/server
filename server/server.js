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
const reportRoutes = require("./routes/reportRoutes");
const todoRoutes = require("./routes/todoRoutes");
const masterListRoutes = require("./routes/masterListRoutes");
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const Employee = require("./models/Employee");
const { ADMIN_USERNAME, buildFullAccess, hashPassword } = require("./utils/auth");
const { requireAuth } = require("./middleware/authMiddleware");
require("./models/Todo");
require("./models/MasterList");

const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.use(authRoutes);
app.use(employeeRoutes);
app.use(requireAuth);
app.use(candidateRoutes);
app.use(templateRoutes);
app.use(interviewRoutes);
app.use(reportRoutes);
app.use(todoRoutes);
app.use(masterListRoutes);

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
        if (!candidateCols.location) {
            await sequelize.getQueryInterface().addColumn('candidates', 'location', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Added 'location' column to candidates");
        }
        if (!candidateCols.expectedSalary) {
            await sequelize.getQueryInterface().addColumn('candidates', 'expectedSalary', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Added 'expectedSalary' column to candidates");
        }
        if (!candidateCols.age) {
            await sequelize.getQueryInterface().addColumn('candidates', 'age', {
                type: require('sequelize').DataTypes.INTEGER,
                allowNull: true
            });
            console.log("Added 'age' column to candidates");
        }
        if (candidateCols.email && candidateCols.email.allowNull === false) {
            await sequelize.getQueryInterface().changeColumn('candidates', 'email', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Updated 'email' column on candidates to allow NULL");
        }
        const interviewCols = await sequelize.getQueryInterface().describeTable('interviews');
        if (interviewCols.candidateEmail && interviewCols.candidateEmail.allowNull === false) {
            await sequelize.getQueryInterface().changeColumn('interviews', 'candidateEmail', {
                type: require('sequelize').DataTypes.STRING,
                allowNull: true
            });
            console.log("Updated 'candidateEmail' column on interviews to allow NULL");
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

        // Ensure ownership columns (createdById, createdByName) exist before querying models
        const { DataTypes } = require('sequelize');
        const qi = sequelize.getQueryInterface();
        const ownedTables = ['candidates', 'interviews', 'email_templates', 'reports', 'report_notes', 'todos', 'employees'];
        for (const table of ownedTables) {
            const cols = await qi.describeTable(table);
            if (!cols.createdById) {
                await qi.addColumn(table, 'createdById', { type: DataTypes.INTEGER, allowNull: true });
                console.log(`Added 'createdById' column to ${table}`);
            }
            if (!cols.createdByName) {
                await qi.addColumn(table, 'createdByName', { type: DataTypes.STRING, allowNull: true });
                console.log(`Added 'createdByName' column to ${table}`);
            }
        }
        const empCols = await qi.describeTable('employees');
        if (!empCols.profilePicture) {
            await qi.addColumn('employees', 'profilePicture', { type: DataTypes.TEXT('long'), allowNull: true });
            console.log("Added 'profilePicture' column to employees");
        }

        // Seed default admin account if missing
        let adminUser = await Employee.findOne({ where: { username: ADMIN_USERNAME } });
        if (!adminUser) {
            adminUser = await Employee.create({
                name: 'Dinesh Kumar',
                role: 'Admin',
                responsibility: 'HR & Administration',
                username: ADMIN_USERNAME,
                password: hashPassword('Pass123'),
                email: ADMIN_USERNAME,
                priorExperience: 0,
                isAdmin: true,
                access: buildFullAccess()
            });
            console.log(`Default admin account seeded (${ADMIN_USERNAME})`);
        }

        // Seed default templates if table is empty
        const standardClosing = `• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergys  E&C Global Limited`;

        const standardBody = `Thank you for showing interest in the {{position}} role at Sathlokhar Synergys E&C Global Limited. We reviewed your profile and are pleased to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
${standardClosing}`;

        const templateCount = await EmailTemplate.count();
        if (templateCount === 0) {
            await EmailTemplate.bulkCreate([
                {
                    position: 'Site Engineer',
                    templateName: 'Site Engineer Interview Invitation',
                    subject: 'Interview Invitation for Site Engineer Role - Sathlokhar Synergys E&C Global Limited',
                    description: 'Standard interview call letter for Site Engineer candidates',
                    content: standardBody
                },
                {
                    position: 'Telecaller',
                    templateName: 'Telecaller Interview Invitation',
                    subject: 'Interview Call: Telecaller Executive Role',
                    description: 'Interview invitation for Telecaller role',
                    content: standardBody
                },
                {
                    position: 'Developer',
                    templateName: 'Developer Technical Interview',
                    subject: 'Interview Schedule for Developer Position',
                    description: 'Technical interview for developers',
                    content: standardBody
                },
                {
                    position: 'Frontend Engineer',
                    templateName: 'Frontend Engineer Interview Invitation',
                    subject: 'Interview Invitation: Frontend Engineer Role',
                    description: 'Interview schedule for frontend engineers',
                    content: standardBody
                }
            ]);
            console.log("Default email templates seeded successfully");
        } else {
            // Update existing templates to match the standard Sathlokhar Synergys interview format
            const existingTemplates = await EmailTemplate.findAll();
            for (const tmpl of existingTemplates) {
                const body = tmpl.content || '';
                const needsFormatUpdate =
                    body.includes('Sathlokhar Synergies') ||
                    /^Dear\s+\{\{candidateName\}\}/i.test(body.trim()) ||
                    !body.includes('FUNCTIONAL OFFICE, 5171, 9th St');
                if (needsFormatUpdate) {
                    const updatedSubject = (tmpl.subject || '').replace(/Sathlokhar Synergies/gi, 'Sathlokhar Synergys');
                    await tmpl.update({
                        subject: updatedSubject,
                        content: standardBody
                    });
                }
            }
        }

        // Backfill any unowned legacy or newly seeded rows to primary admin
        for (const table of ownedTables) {
            await sequelize.query(
                `UPDATE \`${table}\` SET createdById = :adminId, createdByName = :adminName WHERE createdById IS NULL`,
                { replacements: { adminId: adminUser.id, adminName: adminUser.name } }
            );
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