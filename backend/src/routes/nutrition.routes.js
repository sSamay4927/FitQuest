/**
 * Nutrition Routes
 * API endpoints for nutrition/meal tracking
 */

const express = require('express');
const router = express.Router();
const nutritionController = require('../controllers/nutrition.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

// Public routes
router.get('/foods', optionalAuth, nutritionController.searchFoods);
router.get('/foods/:id', nutritionController.getFoodById);
router.get('/categories', nutritionController.getCategories);

// Protected routes
router.use(protect);

// Food management
router.post('/foods', nutritionController.createFood);

// Meal logging
router.get('/today', nutritionController.getTodayLog);
router.get('/log/:date', nutritionController.getLogByDate);
router.post('/meals/:mealType', nutritionController.addFoodToMeal);
router.delete('/meals/:mealType/:foodIndex', nutritionController.removeFoodFromMeal);

// Water tracking
router.post('/water', nutritionController.logWater);

// Stats
router.get('/stats', nutritionController.getStats);

module.exports = router;
