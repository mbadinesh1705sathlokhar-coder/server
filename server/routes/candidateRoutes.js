const express = require("express");
const router = express.Router();

const { createCandidate, 
        getAllCandidates, 
        getCandidateStats,
        getMonthlyHistory,
        updateCandidate,
        getUpdatedCandidates,
        getOneCandidate,
        deleteCandidate
    } = require("../controller/candidateController");

router.get("/candidates/stats", getCandidateStats);

router.get("/candidates/history", getMonthlyHistory);

router.get("/candidates", getAllCandidates);

router.post("/candidates", createCandidate);

router.put("/candidates/:id", updateCandidate);

router.get("/candidates/:id", getOneCandidate);

router.delete("/candidates/:id", deleteCandidate);

module.exports = router;