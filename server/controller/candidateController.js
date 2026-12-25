const Candidate = require("../models/Candidate");
const Interview = require("../models/Interview");
const sequelize = require("../config/db");
const { Op } = require("sequelize");
const { isOwnerOrAdmin, getOwnerStamp, stripOwnerFields } = require("../utils/auth");

const toDateOnlyString = (value) => {
    if (!value) return null;
    const str = String(value).trim();
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(str);
    return match ? match[1] : null;
};

// Matches candidates created within [startDate, endDate] OR having a non-cancelled interview within [startDate, endDate]
const buildDateRangeCondition = async (startDate, endDate) => {
    if (!startDate && !endDate) return null;

    const createdAtRange = {};
    if (startDate) {
        createdAtRange[Op.gte] = startDate.includes('T')
            ? new Date(startDate)
            : new Date(`${startDate}T00:00:00`);
    }
    if (endDate) {
        createdAtRange[Op.lte] = endDate.includes('T')
            ? new Date(endDate)
            : new Date(`${endDate}T23:59:59.999`);
    }

    const startStr = toDateOnlyString(startDate);
    const endStr = toDateOnlyString(endDate);
    let interviewCandidateIds = [];

    if (startStr || endStr) {
        const interviewWhere = {
            candidateId: { [Op.ne]: null },
            status: { [Op.ne]: 'Cancelled' },
            interviewDate: {}
        };
        if (startStr) interviewWhere.interviewDate[Op.gte] = startStr;
        if (endStr) interviewWhere.interviewDate[Op.lte] = endStr;

        const matchingInterviews = await Interview.findAll({
            where: interviewWhere,
            attributes: ['candidateId'],
            raw: true
        });

        interviewCandidateIds = [...new Set(
            matchingInterviews
                .map(item => item.candidateId)
                .filter(id => id !== null && id !== undefined)
        )];
    }

    if (interviewCandidateIds.length === 0) {
        return { createdAt: createdAtRange };
    }

    return {
        [Op.or]: [
            { createdAt: createdAtRange },
            { id: { [Op.in]: interviewCandidateIds } }
        ]
    };
};

const createCandidate = async (req, res, next) => {
    try{
         if (!req.body.fullName || !req.body.fullName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Candidate name is required"
            });
        }
        else if (!req.body.phone || !req.body.phone.trim()) {
            return res.status(400).json({
                success: false,
                message: "Candidate phone is required"
            });
        }
        const createData = stripOwnerFields({ ...req.body });
        createData.email = createData.email && String(createData.email).trim()
            ? String(createData.email).trim()
            : null;
        if (createData.age === '' || createData.age === undefined || createData.age === null) {
            createData.age = null;
        } else {
            const parsedAge = parseInt(createData.age, 10);
            createData.age = isNaN(parsedAge) || parsedAge < 0 ? null : parsedAge;
        }
        if (createData.createdAt) {
            const parsed = new Date(createData.createdAt);
            if (!isNaN(parsed.getTime())) {
                createData.createdAt = parsed;
            } else {
                delete createData.createdAt;
            }
        }
        Object.assign(createData, getOwnerStamp(req.user));
        const candidate = await Candidate.create(createData);
        res.status(201).json(candidate);
    }
    catch(err){
        
        next(err);
    }
}

const bulkCreateCandidates = async (req, res, next) => {
    try {
        const rows = Array.isArray(req.body.candidates) ? req.body.candidates : [];
        if (rows.length === 0) {
            return res.status(400).json({ success: false, message: "No candidate rows provided." });
        }

        const stamp = getOwnerStamp(req.user);
        const imported = [];
        const errors = [];

        for (let i = 0; i < rows.length; i++) {
            const raw = stripOwnerFields({ ...(rows[i] || {}) });
            const rowNum = i + 2; // 1-indexed + header row
            const fullName = String(raw.fullName || '').trim();
            const phone = String(raw.phone || '').trim();

            if (!fullName) {
                errors.push(`Row ${rowNum}: Candidate name is required.`);
                continue;
            }
            if (!phone) {
                errors.push(`Row ${rowNum} (${fullName}): Phone number is required.`);
                continue;
            }

            const email = raw.email && String(raw.email).trim() ? String(raw.email).trim() : null;
            const jobPosition = String(raw.jobPosition || 'General').trim() || 'General';
            const skills = String(raw.skills || 'Not specified').trim() || 'Not specified';
            const expNum = Number(raw.experience);
            const experience = isNaN(expNum) || expNum < 0 ? 0 : Math.round(expNum);
            const ageNum = raw.age !== undefined && raw.age !== null && String(raw.age).trim() !== ''
                ? parseInt(String(raw.age).replace(/[^0-9]/g, ''), 10)
                : NaN;
            const age = isNaN(ageNum) || ageNum < 10 || ageNum > 120 ? null : ageNum;
            const status = String(raw.status || 'Applied').trim() || 'Applied';

            const payload = {
                fullName,
                age,
                email,
                phone,
                location: raw.location ? String(raw.location).trim() : null,
                expectedSalary: raw.expectedSalary ? String(raw.expectedSalary).trim() : null,
                skills,
                experience,
                qualification: raw.qualification ? String(raw.qualification).trim() : null,
                source: raw.source ? String(raw.source).trim() : null,
                jobPosition,
                status,
                remarks: raw.remarks ? String(raw.remarks).trim() : null,
                ...stamp
            };

            if (raw.createdAt) {
                const parsed = new Date(raw.createdAt);
                if (!isNaN(parsed.getTime())) {
                    payload.createdAt = parsed;
                }
            }

            try {
                const created = await Candidate.create(payload);
                imported.push(created);
            } catch (rowErr) {
                const msg = rowErr?.name === 'SequelizeUniqueConstraintError'
                    ? 'Duplicate email or phone already exists.'
                    : (rowErr?.message || 'Failed to save row.');
                errors.push(`Row ${rowNum} (${fullName}): ${msg}`);
            }
        }

        res.status(200).json({
            success: true,
            importedCount: imported.length,
            skippedCount: errors.length,
            errors,
            data: imported
        });
    } catch (err) {
        next(err);
    }
};

const getAllCandidates = async(req,res,next)=>{
    try{
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const status = req.query.status;
        const sort = req.query.sort;
        const startDate = req.query.startDate;
        const endDate = req.query.endDate;
        const isFavourite = req.query.isFavourite;
        const jobPosition = req.query.jobPosition;
        const source = req.query.source;
        const createdById = req.query.createdById;

        let order = [['createdAt', 'DESC']];
        if(sort === 'newest'){
            order = [['createdAt', 'DESC']];
        }
        else if(sort === 'oldest'){
            order = [['createdAt', 'ASC']];
        }
        else if(sort === 'experience_high'){
            order = [['experience', 'DESC'], ['createdAt', 'DESC']];
        }
        else if(sort === 'experience_low'){
            order = [['experience', 'ASC'], ['createdAt', 'DESC']];
        }

        const whereCondition = search ? {
            [Op.or]:[
                {fullName:{[Op.like]: `%${search}%`}},
                {email:{[Op.like]: `%${search}%`}},
                {phone:{[Op.like]: `%${search}%`}},
                {location:{[Op.like]: `%${search}%`}},
                {skills:{[Op.like]: `%${search}%`}},
                {jobPosition:{[Op.like]: `%${search}%`}},
                {qualification:{[Op.like]: `%${search}%`}},
                {source:{[Op.like]: `%${search}%`}},
                {expectedSalary:{[Op.like]: `%${search}%`}},
                {status:{[Op.like]: `%${search}%`}},
                {remarks:{[Op.like]: `%${search}%`}},
                {createdByName:{[Op.like]: `%${search}%`}},
                sequelize.where(sequelize.cast(sequelize.col('age'), 'CHAR'), { [Op.like]: `%${search}%` }),
                sequelize.where(sequelize.cast(sequelize.col('experience'), 'CHAR'), { [Op.like]: `%${search}%` })
            ]
        }:{}

        if(status){
            const statuses = status.split(',').map(s => s.trim()).filter(Boolean);
            if (statuses.length > 1) {
                whereCondition.status = { [Op.in]: statuses };
            } else if (statuses.length === 1) {
                whereCondition.status = statuses[0];
            }
        }

        if (isFavourite === 'true' || isFavourite === '1') {
            whereCondition.isFavourite = true;
        } else if (isFavourite === 'false' || isFavourite === '0') {
            whereCondition.isFavourite = false;
        }

        if (jobPosition && jobPosition !== 'ALL') {
            whereCondition.jobPosition = jobPosition.trim();
        }

        if (source && source !== 'ALL') {
            whereCondition.source = source.trim();
        }

        if (req.user && !req.user.isAdmin) {
            whereCondition.createdById = req.user.id;
        } else if (createdById && createdById !== 'ALL' && !isNaN(Number(createdById))) {
            whereCondition.createdById = Number(createdById);
        }

        const dateCondition = await buildDateRangeCondition(startDate, endDate);
        if (dateCondition) {
            whereCondition[Op.and] = [...(whereCondition[Op.and] || []), dateCondition];
        }
        const totalCandidates = await Candidate.count({where: whereCondition});

        const totalPages = Math.ceil(totalCandidates / limit);
        const candidates = await Candidate.findAll({
            where: whereCondition,
            limit: limit,
            offset: offset,
            order:order
        });

        
       
        res.status(200).json({ success: true, 
                                currentPage: page, 
                                totalPages: totalPages, 
                                totalCandidates:totalCandidates, 
                                data: candidates });
    }
    catch(err){
        next(err);
    }
}

const updateCandidate = async(req,res,next)=>{
    try{
        const candidate = await Candidate.findByPk(req.params.id);
        if(!candidate){
            return res.status(404).json({ success: false, message: "Candidate not found" });
        }
        if (!isOwnerOrAdmin(candidate, req.user)) {
            return res.status(403).json({ success: false, message: "You can only edit candidates that you added." });
        }
        const isMovingToInterview = req.body.status === 'Interview' && candidate.status !== 'Interview';
        const customCreatedAt = req.body.createdAt ? new Date(req.body.createdAt) : null;
        const hasValidCustomDate = customCreatedAt && !isNaN(customCreatedAt.getTime());

        const updateData = stripOwnerFields({ ...req.body });
        delete updateData.createdAt;
        if (Object.prototype.hasOwnProperty.call(updateData, 'email')) {
            updateData.email = updateData.email && String(updateData.email).trim()
                ? String(updateData.email).trim()
                : null;
        }
        if (Object.prototype.hasOwnProperty.call(updateData, 'age')) {
            if (updateData.age === '' || updateData.age === null || updateData.age === undefined) {
                updateData.age = null;
            } else {
                const parsedAge = parseInt(updateData.age, 10);
                updateData.age = isNaN(parsedAge) || parsedAge < 0 ? null : parsedAge;
            }
        }

        await candidate.update(updateData);

        if (hasValidCustomDate) {
            const now = new Date();
            await sequelize.query(
                'UPDATE candidates SET createdAt = :customDate, updatedAt = :now WHERE id = :id',
                { replacements: { customDate: customCreatedAt, now, id: candidate.id } }
            );
            await candidate.reload();
        } else if (isMovingToInterview) {
            const now = new Date();
            await sequelize.query(
                'UPDATE candidates SET createdAt = :now, updatedAt = :now WHERE id = :id',
                { replacements: { now, id: candidate.id } }
            );
            await candidate.reload();
        }
        res.status(200).json({ success: true, message: "Candidate updated successfully", data: candidate });
    }
    catch(err){
        next(err);
    }
}
const getUpdatedCandidates = updateCandidate;

const getOneCandidate = async(req,res,next)=>{
    try{
        const candidate = await Candidate.findByPk(req.params.id);
        if(!candidate){
            return res.status(404).json({ success: false, message: "Candidate not found" });
        }
        if (!isOwnerOrAdmin(candidate, req.user)) {
            return res.status(403).json({ success: false, message: "You do not have access to this candidate." });
        }
        res.status(200).json({ success: true, data: candidate });
    }
    catch(err){
        next(err);
    }
}

const getCandidateStats = async (req, res, next) => {
    try {
        const { startDate, endDate, jobPosition, source, createdById } = req.query;
        const dateWhere = {};
        if (req.user && !req.user.isAdmin) {
            dateWhere.createdById = req.user.id;
        } else if (createdById && createdById !== 'ALL' && !isNaN(Number(createdById))) {
            dateWhere.createdById = Number(createdById);
        }
        if (jobPosition && jobPosition !== 'ALL') {
            dateWhere.jobPosition = jobPosition.trim();
        }
        if (source && source !== 'ALL') {
            dateWhere.source = source.trim();
        }
        const dateCondition = await buildDateRangeCondition(startDate, endDate);
        if (dateCondition) {
            dateWhere[Op.and] = [dateCondition];
        }

        const total = await Candidate.count({ where: dateWhere });
        const applied = await Candidate.count({ where: { ...dateWhere, status: 'Applied' } });
        const screening = await Candidate.count({ where: { ...dateWhere, status: 'Screening' } });
        const interview = await Candidate.count({ where: { ...dateWhere, status: 'Interview' } });
        const selected = await Candidate.count({ where: { ...dateWhere, status: 'Selected' } });
        const rejected = await Candidate.count({ where: { ...dateWhere, status: 'Rejected' } });

        res.status(200).json({
            success: true,
            data: { total, applied, screening, interview, selected, rejected }
        });
    } catch (err) {
        next(err);
    }
};

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const pad2 = (n) => String(n).padStart(2, '0');

const buildMonthEntry = (year, month) => {
    const lastDay = new Date(year, month, 0).getDate();
    const mm = pad2(month);
    const dd = pad2(lastDay);
    return {
        year,
        month,
        monthKey: `${year}-${mm}`,
        fileName: `${MONTH_NAMES[month - 1]} File`,
        monthLabel: `${MONTH_NAMES[month - 1]} ${year}`,
        startDate: `${year}-${mm}-01`,
        endDate: `${year}-${mm}-${dd}`,
        dateRange: `01/${mm}/${year} - ${dd}/${mm}/${year}`,
        total: 0,
        applied: 0,
        screening: 0,
        interview: 0,
        selected: 0,
        rejected: 0
    };
};

const getMonthlyHistory = async (req, res, next) => {
    try {
        const where = req.user && !req.user.isAdmin ? { createdById: req.user.id } : {};
        const candidates = await Candidate.findAll({
            where,
            attributes: ['id', 'status', 'createdAt'],
            order: [['createdAt', 'DESC']]
        });

        const interviews = await Interview.findAll({
            where: {
                candidateId: { [Op.ne]: null },
                status: { [Op.ne]: 'Cancelled' }
            },
            attributes: ['candidateId', 'interviewDate'],
            raw: true
        });

        const interviewMonthsByCandidate = new Map();
        for (const inv of interviews) {
            const match = /^(\d{4})-(\d{2})/.exec(String(inv.interviewDate || ''));
            if (!match) continue;
            const key = `${match[1]}-${match[2]}`;
            if (!interviewMonthsByCandidate.has(inv.candidateId)) {
                interviewMonthsByCandidate.set(inv.candidateId, new Set());
            }
            interviewMonthsByCandidate.get(inv.candidateId).add(key);
        }

        const map = new Map();

        // Always include the current month so it's immediately visible in Data History
        const now = new Date();
        const currentKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
        map.set(currentKey, buildMonthEntry(now.getFullYear(), now.getMonth() + 1));

        for (const c of candidates) {
            const monthKeys = new Set();
            const d = new Date(c.createdAt);
            if (!isNaN(d.getTime())) {
                monthKeys.add(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
            }
            const extraMonths = interviewMonthsByCandidate.get(c.id);
            if (extraMonths) {
                for (const mk of extraMonths) monthKeys.add(mk);
            }

            const st = (c.status || '').toLowerCase();
            for (const key of monthKeys) {
                const [yStr, mStr] = key.split('-');
                const year = parseInt(yStr, 10);
                const month = parseInt(mStr, 10);
                if (!map.has(key)) {
                    map.set(key, buildMonthEntry(year, month));
                }
                const entry = map.get(key);
                entry.total += 1;
                if (st === 'applied') entry.applied += 1;
                else if (st === 'screening') entry.screening += 1;
                else if (st === 'interview') entry.interview += 1;
                else if (st === 'selected') entry.selected += 1;
                else if (st === 'rejected') entry.rejected += 1;
            }
        }

        const data = Array.from(map.values()).sort((a, b) =>
            b.year !== a.year ? b.year - a.year : b.month - a.month
        );

        res.status(200).json({ success: true, count: data.length, data });
    } catch (err) {
        next(err);
    }
};

const getCandidateDateRange = async (req, res, next) => {
    try {
        const where = req.user && !req.user.isAdmin ? { createdById: req.user.id } : {};
        const earliest = await Candidate.findOne({
            where,
            attributes: ['createdAt'],
            order: [['createdAt', 'ASC']]
        });
        const latest = await Candidate.findOne({
            where,
            attributes: ['createdAt'],
            order: [['createdAt', 'DESC']]
        });
        const total = await Candidate.count({ where });

        const toDateStr = (d) => {
            if (!d) return null;
            const dt = new Date(d);
            if (isNaN(dt.getTime())) return null;
            return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
        };

        res.status(200).json({
            success: true,
            data: {
                earliestDate: toDateStr(earliest?.createdAt),
                latestDate: toDateStr(latest?.createdAt),
                total
            }
        });
    } catch (err) {
        next(err);
    }
};

const exportCandidates = async (req, res, next) => {
    try {
        const { startDate, endDate, status, jobPosition, source, sort, createdById } = req.query;
        const whereCondition = {};

        if (status && status !== 'ALL') {
            const statuses = status.split(',').map(s => s.trim()).filter(Boolean);
            whereCondition.status = statuses.length > 1 ? { [Op.in]: statuses } : statuses[0];
        }
        if (jobPosition && jobPosition !== 'ALL') {
            whereCondition.jobPosition = jobPosition.trim();
        }
        if (source && source !== 'ALL') {
            whereCondition.source = source.trim();
        }

        if (req.user && !req.user.isAdmin) {
            whereCondition.createdById = req.user.id;
        } else if (createdById && createdById !== 'ALL' && !isNaN(Number(createdById))) {
            whereCondition.createdById = Number(createdById);
        }
        const dateCondition = await buildDateRangeCondition(startDate, endDate);
        if (dateCondition) {
            whereCondition[Op.and] = [dateCondition];
        }

        const order = sort === 'oldest' ? [['createdAt', 'ASC']] : [['createdAt', 'DESC']];

        const candidates = await Candidate.findAll({
            where: whereCondition,
            attributes: {
                exclude: ['resumeData'],
                include: [
                    [sequelize.literal("CASE WHEN resumeData IS NOT NULL AND resumeData != '' THEN 1 ELSE 0 END"), 'hasResume']
                ]
            },
            order
        });

        const data = candidates.map(c => {
            const plain = c.toJSON();
            plain.hasResume = Boolean(plain.hasResume);
            return plain;
        });

        res.status(200).json({
            success: true,
            totalCandidates: data.length,
            data
        });
    } catch (err) {
        next(err);
    }
};

const deleteCandidate = async (req, res, next) => {
    try {
        const candidate = await Candidate.findByPk(req.params.id);
        if (!candidate) {
            return res.status(404).json({ success: false, message: "Candidate not found" });
        }
        if (!isOwnerOrAdmin(candidate, req.user)) {
            return res.status(403).json({ success: false, message: "You can only delete candidates that you added." });
        }
        await candidate.destroy();
        res.status(200).json({ success: true, message: "Candidate deleted successfully" });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    createCandidate, 
    bulkCreateCandidates,
    getAllCandidates, 
    getCandidateStats,
    getMonthlyHistory,
    getCandidateDateRange,
    exportCandidates,
    updateCandidate, 
    getUpdatedCandidates, 
    getOneCandidate, 
    deleteCandidate
};