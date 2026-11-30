const Candidate = require("../models/Candidate");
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
        const candidate = await Candidate.create(req.body);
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
                {jobPosition:{[Op.like]: `%${search}%`}}
            ]
        }:{}

        if(status){
            whereCondition.status = status;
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
        await candidate.update(req.body);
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
        const total = await Candidate.count();
        const applied = await Candidate.count({ where: { status: 'Applied' } });
        const screening = await Candidate.count({ where: { status: 'Screening' } });
        const interview = await Candidate.count({ where: { status: 'Interview' } });
        const selected = await Candidate.count({ where: { status: 'Selected' } });
        const rejected = await Candidate.count({ where: { status: 'Rejected' } });

        res.status(200).json({
            success: true,
            data: { total, applied, screening, interview, selected, rejected }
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
    updateCandidate, 
    getUpdatedCandidates, 
    getOneCandidate, 
    deleteCandidate
};