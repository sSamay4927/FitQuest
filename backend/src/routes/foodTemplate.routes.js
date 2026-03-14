/**
 * Food Template Routes
 * API endpoints for prebuilt food templates
 */

const express = require('express');
const router = express.Router();
const foodTemplateController = require('../controllers/foodTemplate.controller');

// Search foods - GET /api/food-templates/search?q=chicken
router.get('/search', foodTemplateController.searchFoods);

// Get popular foods - GET /api/food-templates/popular
router.get('/popular', foodTemplateController.getPopularFoods);

// Get all cuisines - GET /api/food-templates/cuisines
router.get('/cuisines', foodTemplateController.getCuisines);

// Get foods by cuisine - GET /api/food-templates/cuisine/:cuisine
router.get('/cuisine/:cuisine', foodTemplateController.getFoodsByCuisine);

// Get all foods (paginated) - GET /api/food-templates?page=1&limit=50
router.get('/', foodTemplateController.getAllFoods);

module.exports = router;
