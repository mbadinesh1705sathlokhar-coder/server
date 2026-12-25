const MasterList = require('../models/MasterList');

const ARRAY_CATEGORIES = [
    'positions',
    'skills',
    'statuses',
    'qualifications',
    'sources',
    'reportDescriptions',
    'employeeRoles',
    'responsibilities'
];

const ALLOWED_CATEGORIES = [
    ...ARRAY_CATEGORIES,
    'roleSkills',
    'voiceCommands'
];

function buildEmptyPayload() {
    return {
        positions: [],
        skills: [],
        roleSkills: {},
        statuses: [],
        qualifications: [],
        sources: [],
        reportDescriptions: [],
        voiceCommands: [],
        employeeRoles: [],
        responsibilities: []
    };
}

function sanitizeStringArray(input) {
    if (!Array.isArray(input)) return null;
    const seen = new Set();
    const out = [];
    for (const item of input) {
        if (typeof item !== 'string') continue;
        const clean = item.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            out.push(clean);
        }
    }
    return out;
}

function sanitizeRoleSkills(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const out = {};
    for (const [role, skills] of Object.entries(input)) {
        const cleanRole = String(role || '').trim();
        if (!cleanRole) continue;
        const cleanSkills = sanitizeStringArray(skills);
        out[cleanRole] = cleanSkills || [];
    }
    return out;
}

function sanitizeVoiceCommands(input) {
    if (!Array.isArray(input)) return null;
    const seen = new Set();
    const out = [];
    for (const item of input) {
        if (!item || typeof item !== 'object') continue;
        const cmd = String(item.command || '').trim();
        if (!cmd) continue;
        const key = cmd.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const reply = String(item.reply || '').trim() || "I'm coming";
        out.push({ command: cmd, reply });
    }
    return out;
}

function sanitizeCategoryData(category, raw) {
    if (category === 'roleSkills') return sanitizeRoleSkills(raw);
    if (category === 'voiceCommands') return sanitizeVoiceCommands(raw);
    return sanitizeStringArray(raw);
}

const getMasterLists = async (req, res, next) => {
    try {
        const rows = await MasterList.findAll();
        const result = buildEmptyPayload();

        for (const row of rows) {
            if (!ALLOWED_CATEGORIES.includes(row.category)) continue;
            try {
                const parsed = JSON.parse(row.data);
                const sanitized = sanitizeCategoryData(row.category, parsed);
                if (sanitized !== null) {
                    result[row.category] = sanitized;
                }
            } catch {
                // Ignore corrupted JSON and keep empty default
            }
        }

        res.status(200).json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
};

const updateMasterListCategory = async (req, res, next) => {
    try {
        const { category } = req.params;
        if (!ALLOWED_CATEGORIES.includes(category)) {
            return res.status(400).json({
                success: false,
                message: `Invalid master list category: ${category}`
            });
        }

        const sanitized = sanitizeCategoryData(category, req.body?.data);
        if (sanitized === null) {
            return res.status(400).json({
                success: false,
                message: `Invalid data format for category: ${category}`
            });
        }

        const serialized = JSON.stringify(sanitized);
        const existing = await MasterList.findOne({ where: { category } });
        if (existing) {
            await existing.update({ data: serialized });
        } else {
            await MasterList.create({ category, data: serialized });
        }

        res.status(200).json({
            success: true,
            category,
            data: sanitized
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getMasterLists,
    updateMasterListCategory
};
