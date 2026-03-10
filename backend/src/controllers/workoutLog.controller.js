/**
 * Workout Log Controller
 * HTTP handlers for workout session tracking
 */

const workoutLogService = require('../services/workoutLog.service');
const { asyncHandler } = require('../middleware/error.middleware');

const workoutLogController = {
    /**
     * Start workout session
     * POST /api/workout-logs/start
     */
    startWorkout: asyncHandler(async (req, res) => {
        const { workoutId } = req.body;
        const result = await workoutLogService.startWorkout(req.user._id, workoutId);

        res.status(201).json({
            success: true,
            message: result.message,
            data: {
                logId: result.logId,
                workout: result.workout,
            },
        });
    }),

    /**
     * Log a set
     * POST /api/workout-logs/:logId/sets
     */
    logSet: asyncHandler(async (req, res) => {
        const { exerciseIndex, ...setData } = req.body;
        const result = await workoutLogService.logSet(req.params.logId, exerciseIndex, setData);

        res.json({
            success: true,
            message: result.message,
            data: {
                set: result.set,
                totalSets: result.totalSets,
                comboMultiplier: result.comboMultiplier,
            },
        });
    }),

    /**
     * Complete exercise
     * POST /api/workout-logs/:logId/exercises/:index/complete
     */
    completeExercise: asyncHandler(async (req, res) => {
        const result = await workoutLogService.completeExercise(
            req.params.logId,
            parseInt(req.params.index)
        );

        res.json({
            success: true,
            message: result.message,
            data: {
                completed: result.completed,
                total: result.total,
                progress: result.progress,
            },
        });
    }),

    /**
     * Complete workout
     * POST /api/workout-logs/:logId/complete
     */
    completeWorkout: asyncHandler(async (req, res) => {
        const result = await workoutLogService.completeWorkout(
            req.params.logId,
            req.user._id,
            req.body
        );

        res.json({
            success: true,
            message: result.message,
            data: {
                log: result.log,
                xpEarned: result.xpEarned,
                itemsEarned: result.itemsEarned,
                newStreak: result.newStreak,
            },
        });
    }),

    /**
     * Get workout history
     * GET /api/workout-logs/history
     */
    getHistory: asyncHandler(async (req, res) => {
        const result = await workoutLogService.getHistory(req.user._id, req.query);

        res.json({
            success: true,
            data: result,
        });
    }),

    /**
     * Get progress stats
     * GET /api/workout-logs/stats
     */
    getProgressStats: asyncHandler(async (req, res) => {
        const { period = 'week' } = req.query;
        const stats = await workoutLogService.getProgressStats(req.user._id, period);

        res.json({
            success: true,
            data: { stats },
        });
    }),
};

module.exports = workoutLogController;
