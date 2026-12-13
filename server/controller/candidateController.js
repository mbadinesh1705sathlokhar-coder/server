const Candidate = require("../models/Candidate");
const sequelize = require("../config/db");
const { Op } = require("sequelize");

const createCandidate = async (req, res, next) => {
    try{
         if (!req.body.fullName || !req.body.fullName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Candidate name is required"
            });
        }
        else if (!req.body.email || !req.body.email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Candidate email is required"
            });
        }
        else if (!req.body.phone || !req.body.phone.trim()) {
            return res.status(400).json({
                success: false,
                message: "Candidate phone is required"
            });
        }
        const createData = { ...req.body };
        if (createData.createdAt) {
            const parsed = new Date(createData.createdAt);
            if (!isNaN(parsed.getTime())) {
                createData.createdAt = parsed;
            } else {
                delete createData.createdAt;
            }
        }
        const candidate = await Candidate.create(createData);
        res.status(201).json(candidate);
    }
    catch(err){
        
        next(err);
    }
}

const getAllCandidates = async(req,res,next)=>{
    try{
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search;
        const status = req.query.status;
        const sort = req.query.sort;
        const startDate = req.query.startDate;
        const endDate = req.query.endDate;
        const isFavourite = req.query.isFavourite;
        const jobPosition = req.query.jobPosition;
        const source = req.query.source;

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
                {skills:{[Op.like]: `%${search}%`}},
                {jobPosition:{[Op.like]: `%${search}%`}},
                {source:{[Op.like]: `%${search}%`}}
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

        if (startDate || endDate) {
            whereCondition.createdAt = {};
            if (startDate) {
                const sDate = startDate.includes('T') ? new Date(startDate) : new Date(`${startDate}T00:00:00`);
                whereCondition.createdAt[Op.gte] = sDate;
            }
            if (endDate) {
                const eDate = endDate.includes('T') ? new Date(endDate) : new Date(`${endDate}T23:59:59.999`);
                whereCondition.createdAt[Op.lte] = eDate;
            }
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
        const isMovingToInterview = req.body.status === 'Interview' && candidate.status !== 'Interview';
        const customCreatedAt = req.body.createdAt ? new Date(req.body.createdAt) : null;
        const hasValidCustomDate = customCreatedAt && !isNaN(customCreatedAt.getTime());

        const updateData = { ...req.body };
        delete updateData.createdAt;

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
        res.status(200).json({ success: true, data: candidate });
    }
    catch(err){
        next(err);
    }
}

const getCandidateStats = async (req, res, next) => {
    try {
        const { startDate, endDate, jobPosition, source } = req.query;
        const dateWhere = {};
        if (jobPosition && jobPosition !== 'ALL') {
            dateWhere.jobPosition = jobPosition.trim();
        }
        if (source && source !== 'ALL') {
            dateWhere.source = source.trim();
        }
        if (startDate || endDate) {
            dateWhere.createdAt = {};
            if (startDate) {
                dateWhere.createdAt[Op.gte] = startDate.includes('T') ? new Date(startDate) : new Date(`${startDate}T00:00:00`);
            }
            if (endDate) {
                dateWhere.createdAt[Op.lte] = endDate.includes('T') ? new Date(endDate) : new Date(`${endDate}T23:59:59.999`);
            }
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
        const candidates = await Candidate.findAll({
            attributes: ['id', 'status', 'createdAt'],
            order: [['createdAt', 'DESC']]
        });

        const map = new Map();

        // Always include the current month so it's immediately visible in Data History
        const now = new Date();
        const currentKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
        map.set(currentKey, buildMonthEntry(now.getFullYear(), now.getMonth() + 1));

        for (const c of candidates) {
            const d = new Date(c.createdAt);
            if (isNaN(d.getTime())) continue;
            const year = d.getFullYear();
            const month = d.getMonth() + 1;
            const key = `${year}-${pad2(month)}`;
            if (!map.has(key)) {
                map.set(key, buildMonthEntry(year, month));
            }
            const entry = map.get(key);
            entry.total += 1;
            const st = (c.status || '').toLowerCase();
            if (st === 'applied') entry.applied += 1;
            else if (st === 'screening') entry.screening += 1;
            else if (st === 'interview') entry.interview += 1;
            else if (st === 'selected') entry.selected += 1;
            else if (st === 'rejected') entry.rejected += 1;
        }

        const data = Array.from(map.values()).sort((a, b) =>
            b.year !== a.year ? b.year - a.year : b.month - a.month
        );

        res.status(200).json({ success: true, count: data.length, data });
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
        await candidate.destroy();
        res.status(200).json({ success: true, message: "Candidate deleted successfully" });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    createCandidate, 
    getAllCandidates, 
    getCandidateStats,
    getMonthlyHistory,
    updateCandidate, 
    getUpdatedCandidates, 
    getOneCandidate, 
    deleteCandidate
};