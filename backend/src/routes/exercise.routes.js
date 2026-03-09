/**
 * Exercise Routes
 * API endpoints for exercises
 */

const express = require('express');
const router = express.Router();
const exerciseController = require('../controllers/exercise.controller');
const { optionalAuth } = require('../middleware/auth.middleware');

// All routes are public (with optional auth)
router.get('/categories', exerciseController.getCategories);
router.get('/muscle-groups', exerciseController.getMuscleGroups);
router.get('/', optionalAuth, exerciseController.getExercises);
router.get('/:id', exerciseController.getExerciseById);

module.exports = router;
