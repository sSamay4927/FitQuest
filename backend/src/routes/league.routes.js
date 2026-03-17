/**
 * League Routes
 * API endpoints for leagues
 */

const express = require('express');
const router = express.Router();

const leagueController = require('../controllers/league.controller');
const { protect } = require('../middleware/auth.middleware');

// Public routes
router.get('/', leagueController.getLeagues);
router.get('/:id/leaderboard', leagueController.getLeaderboard);

// Protected routes
router.get('/my', protect, leagueController.getMyLeague);
router.post('/join', protect, leagueController.joinLeague);

module.exports = router;
