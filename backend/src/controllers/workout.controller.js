/**
 * Workout Controller
 * HTTP request handlers for workouts
 */

const workoutService = require('../services/workout.service');
const { asyncHandler } = require('../middleware/error.middleware');

const workoutController = {
    /**
     * Get all workouts with filters
     * GET /api/workouts
     */
    getWorkouts: asyncHandler(async (req, res) => {
        const { page, limit, sort, ...filters } = req.query;
        const result = await workoutService.getWorkouts(filters, { page, limit, sort });

        res.json({
            success: true,
            data: result,
        });
    }),

    /**
     * Get workout by ID
     * GET /api/workouts/:id
     */
    getWorkoutById: asyncHandler(async (req, res) => {
        const workout = await workoutService.getWorkoutById(req.params.id);

        res.json({
            success: true,
            data: { workout },
        });
    }),

    /**
     * Create workout
     * POST /api/workouts
     */
    createWorkout: asyncHandler(async (req, res) => {
        const workout = await workoutService.createWorkout(req.user._id, req.body);

        res.status(201).json({
            success: true,
            message: '⚔️ New quest created!',
            data: { workout },
        });
    }),

    /**
     * Update workout
     * PATCH /api/workouts/:id
     */
    updateWorkout: asyncHandler(async (req, res) => {
        const workout = await workoutService.updateWorkout(
            req.params.id,
            req.user._id,
            req.body
        );

        res.json({
            success: true,
            message: 'Quest updated!',
            data: { workout },
        });
    }),

    /**
     * Delete workout
     * DELETE /api/workouts/:id
     */
    deleteWorkout: asyncHandler(async (req, res) => {
        await workoutService.deleteWorkout(req.params.id, req.user._id);

        res.json({
            success: true,
            message: 'Quest removed from the realm!',
        });
    }),

    /**
     * Get featured workouts
     * GET /api/workouts/featured
     */
    getFeaturedWorkouts: asyncHandler(async (req, res) => {
        const { limit } = req.query;
        const workouts = await workoutService.getFeaturedWorkouts(
            req.user?._id,
            parseInt(limit) || 6
        );

        res.json({
            success: true,
            data: { workouts },
        });
    }),

    /**
     * Get workout categories
     * GET /api/workouts/categories
     */
    getCategories: asyncHandler(async (req, res) => {
        const categories = await workoutService.getCategories();

        res.json({
            success: true,
            data: { categories },
        });
    }),

    /**
     * Rate workout
     * POST /api/workouts/:id/rate
     */
    rateWorkout: asyncHandler(async (req, res) => {
        const { rating } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                error: 'Rating must be between 1 and 5',
            });
        }

        const result = await workoutService.rateWorkout(
            req.params.id,
            req.user._id,
            rating
        );

        res.json({
            success: true,
            message: result.message,
            data: { rating: result.rating },
        });
    }),
};

module.exports = workoutController;
