const express = require("express");
const router = express.Router();

const { createCandidate, 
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
    } = require("../controller/candidateController");

const { requirePermission, requireAnyPermission } = require("../middleware/authMiddleware");

router.get("/candidates/stats", getCandidateStats);

router.get("/candidates/history", getMonthlyHistory);

router.get("/candidates/date-range", getCandidateDateRange);

router.get("/candidates/export", exportCandidates);

router.get("/candidates", getAllCandidates);

router.post("/candidates", requirePermission("candidates", "add"), createCandidate);

router.post("/candidates/bulk-import", requirePermission("candidates", "add"), bulkCreateCandidates);

router.put("/candidates/:id", requireAnyPermission([["candidates", "edit"], ["interestedCandidates", "edit"]]), updateCandidate);

router.get("/candidates/:id", getOneCandidate);

router.delete("/candidates/:id", requireAnyPermission([["candidates", "edit"], ["interestedCandidates", "edit"]]), deleteCandidate);

module.exports = router;