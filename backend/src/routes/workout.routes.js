/**
 * Workout Routes
 * API endpoints for workout management
 */

const express = require('express');
const router = express.Router();
const workoutController = require('../controllers/workout.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { validateBody, validateQuery } = require('../middleware/validation.middleware');
const { workoutSchema, paginationSchema } = require('../utils/validators');

// Public routes (with optional auth for personalization)
router.get('/featured', optionalAuth, workoutController.getFeaturedWorkouts);
router.get('/categories', workoutController.getCategories);
router.get('/', optionalAuth, validateQuery(paginationSchema), workoutController.getWorkouts);
router.get('/:id', optionalAuth, workoutController.getWorkoutById);

// Protected routes
router.use(protect);
router.post('/', validateBody(workoutSchema), workoutController.createWorkout);
router.patch('/:id', workoutController.updateWorkout);
router.delete('/:id', workoutController.deleteWorkout);
router.post('/:id/rate', workoutController.rateWorkout);

module.exports = router;
