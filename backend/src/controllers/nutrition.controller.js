/**
 * Nutrition Controller
 * HTTP handlers for nutrition/meal tracking
 */

const nutritionService = require('../services/nutrition.service');
const { asyncHandler } = require('../middleware/error.middleware');

const nutritionController = {
    /**
     * Search foods
     * GET /api/nutrition/foods
     */
    searchFoods: asyncHandler(async (req, res) => {
        const { q, category, limit } = req.query;
        const foods = await nutritionService.searchFoods(q, { category, limit });

        res.json({
            success: true,
            data: { foods },
        });
    }),

    /**
     * Get food by ID
     * GET /api/nutrition/foods/:id
     */
    getFoodById: asyncHandler(async (req, res) => {
        const food = await nutritionService.getFoodById(req.params.id);

        res.json({
            success: true,
            data: { food },
        });
    }),

    /**
     * Create custom food
     * POST /api/nutrition/foods
     */
    createFood: asyncHandler(async (req, res) => {
        const food = await nutritionService.createFood(req.user._id, req.body);

        res.status(201).json({
            success: true,
            message: '🍎 Custom food created!',
            data: { food },
        });
    }),

    /**
     * Get today's meal log
     * GET /api/nutrition/today
     */
    getTodayLog: asyncHandler(async (req, res) => {
        const log = await nutritionService.getTodayLog(req.user._id);

        res.json({
            success: true,
            data: {
                log,
                progress: log.getProgress(),
            },
        });
    }),

    /**
     * Get meal log by date
     * GET /api/nutrition/log/:date
     */
    getLogByDate: asyncHandler(async (req, res) => {
        const log = await nutritionService.getLogByDate(req.user._id, req.params.date);

        res.json({
            success: true,
            data: {
                log,
                progress: log?.getProgress() || null,
            },
        });
    }),

    /**
     * Add food to meal
     * POST /api/nutrition/meals/:mealType
     */
    addFoodToMeal: asyncHandler(async (req, res) => {
        const result = await nutritionService.addFoodToMeal(
            req.user._id,
            req.params.mealType,
            req.body
        );

        res.json({
            success: true,
            message: result.message,
            data: {
                log: result.log,
                addedFood: result.addedFood,
            },
        });
    }),

    /**
     * Remove food from meal
     * DELETE /api/nutrition/meals/:mealType/:foodIndex
     */
    removeFoodFromMeal: asyncHandler(async (req, res) => {
        const result = await nutritionService.removeFoodFromMeal(
            req.user._id,
            req.params.mealType,
            parseInt(req.params.foodIndex)
        );

        res.json({
            success: true,
            message: result.message,
            data: { log: result.log },
        });
    }),

    /**
     * Log water intake
     * POST /api/nutrition/water
     */
    logWater: asyncHandler(async (req, res) => {
        const { glasses = 1 } = req.body;
        const result = await nutritionService.logWater(req.user._id, glasses);

        res.json({
            success: true,
            message: result.message,
            data: result,
        });
    }),

    /**
     * Get nutrition stats
     * GET /api/nutrition/stats
     */
    getStats: asyncHandler(async (req, res) => {
        const { period = 'week' } = req.query;
        const stats = await nutritionService.getStats(req.user._id, period);

        res.json({
            success: true,
            data: { stats },
        });
    }),

    /**
     * Get food categories
     * GET /api/nutrition/categories
     */
    getCategories: asyncHandler(async (req, res) => {
        const categories = await nutritionService.getCategories();

        res.json({
            success: true,
            data: { categories },
        });
    }),
};

module.exports = nutritionController;
