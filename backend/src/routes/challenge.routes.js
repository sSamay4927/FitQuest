/**
 * Challenge Routes
 * API endpoints for challenges
 */

const express = require('express');
const router = express.Router();

const challengeController = require('../controllers/challenge.controller');
const { protect } = require('../middleware/auth.middleware');

// Public routes
router.get('/', challengeController.getChallenges);
router.get('/:id', challengeController.getChallenge);
router.get('/:id/leaderboard', challengeController.getLeaderboard);

// Protected routes
router.post('/', protect, challengeController.createChallenge);
router.post('/sprint', protect, challengeController.createSprint);
router.get('/user/my', protect, challengeController.getMyChallenges);
router.post('/:id/join', protect, challengeController.joinChallenge);
router.post('/:id/leave', protect, challengeController.leaveChallenge);
router.post('/:id/score', protect, challengeController.updateScore);

module.exports = router;
