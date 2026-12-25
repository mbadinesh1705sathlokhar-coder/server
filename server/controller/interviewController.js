const Interview = require('../models/Interview');
const Candidate = require('../models/Candidate');
const sequelize = require('../config/db');
const { isOwnerOrAdmin, getOwnerStamp } = require('../utils/auth');

// Get all interviews
const getAllInterviews = async (req, res) => {
    try {
        const { status, platform } = req.query;
        const whereClause = {};

        if (status && status !== 'ALL') {
            whereClause.status = status;
        }
        if (platform && platform !== 'ALL') {
            whereClause.platform = platform;
        }
        if (req.user && !req.user.isAdmin) {
            whereClause.createdById = req.user.id;
        }

        const interviews = await Interview.findAll({
            where: whereClause,
            order: [['interviewDate', 'ASC'], ['interviewTime', 'ASC']]
        });

        return res.status(200).json({
            success: true,
            count: interviews.length,
            data: interviews
        });
    } catch (error) {
        console.error('Error fetching interviews:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve interviews',
            error: error.message
        });
    }
};

// Schedule a new interview
const scheduleInterview = async (req, res) => {
    try {
        const {
            candidateId,
            candidateName,
            candidateEmail,
            position,
            platform,
            meetingLink,
            interviewDate,
            interviewTime,
            duration,
            notes
        } = req.body;

        if (!candidateName || !interviewDate || !interviewTime) {
            return res.status(400).json({
                success: false,
                message: 'Candidate Name, Date and Time are required'
            });
        }

        // Generate meeting link if not provided
        let generatedLink = meetingLink;
        if (!generatedLink || generatedLink.trim() === '') {
            const code = Math.random().toString(36).substring(2, 6) + '-' + Math.random().toString(36).substring(2, 6);
            if (platform === 'Google Meet') {
                generatedLink = `https://meet.google.com/${code}`;
            } else if (platform === 'Zoom') {
                generatedLink = `https://zoom.us/j/${Math.floor(1000000000 + Math.random() * 9000000000)}`;
            } else {
                // Default Microsoft Teams
                generatedLink = `https://teams.microsoft.com/l/meetup-join/sathlokhar-${code}`;
            }
        }

        if (candidateId) {
            const targetCandidate = await Candidate.findByPk(candidateId);
            if (!targetCandidate) {
                return res.status(404).json({ success: false, message: 'Candidate not found' });
            }
            if (!isOwnerOrAdmin(targetCandidate, req.user)) {
                return res.status(403).json({ success: false, message: 'You can only schedule interviews for candidates that you added.' });
            }
        }

        const newInterview = await Interview.create({
            candidateId: candidateId || null,
            candidateName: candidateName.trim(),
            candidateEmail: candidateEmail && String(candidateEmail).trim() ? String(candidateEmail).trim() : null,
            position: position ? position.trim() : 'Candidate',
            platform: platform || 'Microsoft Teams',
            meetingLink: generatedLink,
            interviewDate,
            interviewTime,
            duration: duration || '45 mins',
            notes: notes ? notes.trim() : null,
            status: 'Scheduled',
            ...getOwnerStamp(req.user)
        });

        // Also ensure candidate status is updated to 'Interview' and moved to current month/date
        if (candidateId) {
            try {
                const now = new Date();
                await sequelize.query(
                    'UPDATE candidates SET status = :status, createdAt = :now, updatedAt = :now WHERE id = :id',
                    { replacements: { status: 'Interview', now, id: candidateId } }
                );
            } catch (candErr) {
                console.warn('Could not update candidate status:', candErr.message);
            }
        }

        return res.status(201).json({
            success: true,
            message: `Interview scheduled with ${candidateName} via ${newInterview.platform}!`,
            data: newInterview
        });
    } catch (error) {
        console.error('Error scheduling interview:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to schedule interview',
            error: error.message
        });
    }
};

// Update interview (reschedule, change status, etc.)
const updateInterview = async (req, res) => {
    try {
        const { id } = req.params;
        const interview = await Interview.findByPk(id);

        if (!interview) {
            return res.status(404).json({
                success: false,
                message: 'Interview not found'
            });
        }
        if (!isOwnerOrAdmin(interview, req.user)) {
            return res.status(403).json({
                success: false,
                message: 'You can only modify interviews that you scheduled.'
            });
        }

        const {
            platform,
            meetingLink,
            interviewDate,
            interviewTime,
            duration,
            notes,
            status
        } = req.body;

        await interview.update({
            ...(platform && { platform }),
            ...(meetingLink !== undefined && { meetingLink }),
            ...(interviewDate && { interviewDate }),
            ...(interviewTime && { interviewTime }),
            ...(duration && { duration }),
            ...(notes !== undefined && { notes }),
            ...(status && { status })
        });

        return res.status(200).json({
            success: true,
            message: 'Interview updated successfully',
            data: interview
        });
    } catch (error) {
        console.error('Error updating interview:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to update interview',
            error: error.message
        });
    }
};

// Delete interview
const deleteInterview = async (req, res) => {
    try {
        const { id } = req.params;
        const interview = await Interview.findByPk(id);

        if (!interview) {
            return res.status(404).json({
                success: false,
                message: 'Interview not found'
            });
        }
        if (!isOwnerOrAdmin(interview, req.user)) {
            return res.status(403).json({
                success: false,
                message: 'You can only modify interviews that you scheduled.'
            });
        }

        await interview.destroy();

        return res.status(200).json({
            success: true,
            message: 'Interview record removed successfully'
        });
    } catch (error) {
        console.error('Error deleting interview:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to delete interview',
            error: error.message
        });
    }
};

module.exports = {
    getAllInterviews,
    scheduleInterview,
    updateInterview,
    deleteInterview
};
