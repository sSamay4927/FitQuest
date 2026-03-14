/**
 * Food Template Controller
 * Handles API endpoints for food templates
 */

const foodTemplateService = require('../services/foodTemplate.service');

// Search food templates
exports.searchFoods = async (req, res) => {
    try {
        const { q, limit = 20 } = req.query;
        const foods = foodTemplateService.searchFoods(q, parseInt(limit));

        res.json({
            success: true,
            data: { foods }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to search foods'
        });
    }
};

// Get popular foods for quick selection
exports.getPopularFoods = async (req, res) => {
    try {
        const { limit = 30 } = req.query;
        const foods = foodTemplateService.getPopularFoods(parseInt(limit));

        res.json({
            success: true,
            data: { foods }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get popular foods'
        });
    }
};

// Get all cuisines
exports.getCuisines = async (req, res) => {
    try {
        const cuisines = foodTemplateService.getCuisines();

        res.json({
            success: true,
            data: { cuisines }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get cuisines'
        });
    }
};

// Get foods by cuisine
exports.getFoodsByCuisine = async (req, res) => {
    try {
        const { cuisine } = req.params;
        const foods = foodTemplateService.getFoodsByCuisine(cuisine);

        res.json({
            success: true,
            data: { foods }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get foods by cuisine'
        });
    }
};

// Get all foods (paginated)
exports.getAllFoods = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const result = foodTemplateService.getAllFoods(parseInt(page), parseInt(limit));

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get foods'
        });
    }
};
