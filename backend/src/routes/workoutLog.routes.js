/**
 * Workout Log Routes
 * API endpoints for workout session tracking
 */

const express = require('express');
const router = express.Router();
const workoutLogController = require('../controllers/workoutLog.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(protect);

// Session management
router.post('/start', workoutLogController.startWorkout);
router.post('/:logId/sets', workoutLogController.logSet);
router.post('/:logId/exercises/:index/complete', workoutLogController.completeExercise);
router.post('/:logId/complete', workoutLogController.completeWorkout);

// History and stats
router.get('/history', workoutLogController.getHistory);
router.get('/stats', workoutLogController.getProgressStats);

module.exports = router;
