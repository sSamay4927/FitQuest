/**
 * Workout Log Service
 * Business logic for tracking completed workouts
 */

const WorkoutLog = require('../models/WorkoutLog.model');
const Workout = require('../models/Workout.model');
const User = require('../models/User.model');
const { ApiError } = require('../middleware/error.middleware');
const { calculateWorkoutXP } = require('../utils/helpers');
const { RETRO_GAME } = require('../utils/constants');

const workoutLogService = {
    /**
     * Start a workout session
     */
    startWorkout: async (userId, workoutId) => {
        const workout = await Workout.findById(workoutId).populate('exercises.exercise');
        if (!workout) {
            throw new ApiError(404, 'Quest not found!');
        }

        const workoutLog = new WorkoutLog({
            user: userId,
            workout: workoutId,
            startTime: new Date(),
            status: 'in-progress',
            exercisesPerformed: workout.exercises
                .filter(ex => ex.exercise) // Filter out broken references
                .map((ex) => ({
                    exercise: ex.exercise._id,
                    sets: [],
                    completed: false,
                })),
        });

        await workoutLog.save();

        return {
            logId: workoutLog._id,
            workout,
            message: `⚔️ ${workout.retroTheme?.battleCry || 'Quest started!'} Let's go!`,
        };
    },

    /**
     * Log exercise set
     */
    logSet: async (logId, exerciseIndex, setData) => {
        const log = await WorkoutLog.findById(logId);
        if (!log) {
            throw new ApiError(404, 'Workout session not found!');
        }

        if (log.status !== 'in-progress') {
            throw new ApiError(400, 'This quest has already ended!');
        }

        const exercise = log.exercisesPerformed[exerciseIndex];
        if (!exercise) {
            throw new ApiError(400, 'Exercise not found in this workout!');
        }

        exercise.sets.push({
            reps: setData.reps,
            weight: setData.weight || 0,
            duration: setData.duration || 0,
            restTime: setData.restTime || 0,
            isPersonalRecord: setData.isPersonalRecord || false,
        });

        await log.save();

        // Calculate combo multiplier based on consecutive sets
        const totalSets = log.exercisesPerformed.reduce((sum, ex) => sum + ex.sets.length, 0);
        const comboMultiplier = Math.min(1 + Math.floor(totalSets / 5) * 0.1, 2);

        return {
            set: exercise.sets[exercise.sets.length - 1],
            totalSets,
            comboMultiplier,
            message: totalSets % 5 === 0 ? `🔥 ${totalSets} SET COMBO!` : 'Set logged!',
        };
    },

    /**
     * Complete an exercise
     */
    completeExercise: async (logId, exerciseIndex) => {
        const log = await WorkoutLog.findById(logId);
        if (!log) {
            throw new ApiError(404, 'Workout session not found!');
        }

        const exercise = log.exercisesPerformed[exerciseIndex];
        if (!exercise) {
            throw new ApiError(400, 'Exercise not found!');
        }

        exercise.completed = true;
        await log.save();

        const completedCount = log.exercisesPerformed.filter((e) => e.completed).length;
        const totalCount = log.exercisesPerformed.length;

        return {
            completed: completedCount,
            total: totalCount,
            progress: Math.round((completedCount / totalCount) * 100),
            message: completedCount === totalCount ? '🏆 All exercises complete!' : `${completedCount}/${totalCount} exercises done!`,
        };
    },

    /**
     * Complete workout and calculate XP
     */
    completeWorkout: async (logId, userId, feedback = {}) => {
        const log = await WorkoutLog.findById(logId).populate('workout');
        if (!log) {
            throw new ApiError(404, 'Workout session not found!');
        }

        if (log.user.toString() !== userId.toString()) {
            throw new ApiError(403, 'This is not your quest!');
        }

        if (log.status === 'completed') {
            throw new ApiError(400, 'Quest already completed!');
        }

        // Calculate completion time
        log.completionTime = new Date();
        log.duration = Math.round((log.completionTime - log.startTime) / 1000 / 60); // minutes
        log.status = 'completed';

        // Calculate calories burned (rough estimate)
        const caloriesPerMinute = log.workout.difficulty === 'Advanced' ? 12 : log.workout.difficulty === 'Intermediate' ? 9 : 6;
        log.performanceMetrics = {
            totalSets: log.exercisesPerformed.reduce((sum, ex) => sum + ex.sets.length, 0),
            totalReps: log.exercisesPerformed.reduce(
                (sum, ex) => sum + ex.sets.reduce((s, set) => s + (set.reps || 0), 0),
                0
            ),
            totalWeight: log.exercisesPerformed.reduce(
                (sum, ex) => sum + ex.sets.reduce((s, set) => s + (set.weight || 0) * (set.reps || 1), 0),
                0
            ),
            caloriesBurned: Math.round(log.duration * caloriesPerMinute),
        };

        // Calculate XP
        const baseXP = log.workout.xpReward || 100;
        const completionBonus = log.exercisesPerformed.every((e) => e.completed) ? 50 : 0;
        const comboBonus = Math.floor(log.performanceMetrics.totalSets / 5) * 10;
        const streakBonus = 0; // Will be calculated with user streak

        log.xpEarned = {
            base: baseXP,
            bonuses: {
                completion: completionBonus,
                combo: comboBonus,
                streak: streakBonus,
            },
            total: baseXP + completionBonus + comboBonus + streakBonus,
        };

        // Add feedback
        if (feedback.rating) log.userFeedback = { rating: feedback.rating, feeling: feedback.feeling };

        // Retro theme completion
        log.retroTheme = {
            comboMultiplier: 1 + comboBonus / 100,
            bossDefeated: log.exercisesPerformed.every((e) => e.completed),
            itemsEarned: [],
        };

        // Random item drop
        if (Math.random() < 0.3) {
            const items = ['🧪 Potion', '⭐ Star', '💎 Gem', '🗡️ Sword Shard', '🛡️ Shield Piece'];
            log.retroTheme.itemsEarned.push(items[Math.floor(Math.random() * items.length)]);
        }

        await log.save();

        // Update user XP and streak
        const user = await User.findById(userId);
        user.retroProfile.xp += log.xpEarned.total;
        user.retroProfile.totalXPEarned += log.xpEarned.total;
        user.retroProfile.totalWorkoutsCompleted += 1;
        await user.updateStreak();
        await user.save();

        // Update workout usage stats
        await Workout.findByIdAndUpdate(log.workout._id, {
            $inc: { 'usageStats.timesCompleted': 1 },
            'usageStats.lastCompleted': new Date(),
        });

        return {
            log,
            xpEarned: log.xpEarned,
            itemsEarned: log.retroTheme.itemsEarned,
            newStreak: user.currentStreak,
            message: log.retroTheme.bossDefeated
                ? `🏆 VICTORY! ${log.workout.retroTheme?.bossName || 'Boss'} defeated! +${log.xpEarned.total} XP`
                : `⚔️ Quest complete! +${log.xpEarned.total} XP`,
        };
    },

    /**
     * Get workout history
     */
    getHistory: async (userId, filters = {}) => {
        const { page = 1, limit = 10, startDate, endDate } = filters;
        const query = { user: userId, status: 'completed' };

        if (startDate || endDate) {
            query.completionTime = {};
            if (startDate) query.completionTime.$gte = new Date(startDate);
            if (endDate) query.completionTime.$lte = new Date(endDate);
        }

        const [logs, total] = await Promise.all([
            WorkoutLog.find(query)
                .populate('workout', 'name category difficulty retroTheme.questName')
                .select('completionTime duration xpEarned performanceMetrics retroTheme')
                .sort('-completionTime')
                .skip((page - 1) * limit)
                .limit(limit),
            WorkoutLog.countDocuments(query),
        ]);

        return {
            logs,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        };
    },

    /**
     * Get progress stats
     */
    getProgressStats: async (userId, period = 'week') => {
        const now = new Date();
        let startDate;

        switch (period) {
            case 'month':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case 'year':
                startDate = new Date(now.setFullYear(now.getFullYear() - 1));
                break;
            default:
                startDate = new Date(now.setDate(now.getDate() - 7));
        }

        const stats = await WorkoutLog.aggregate([
            {
                $match: {
                    user: userId,
                    status: 'completed',
                    completionTime: { $gte: startDate },
                },
            },
            {
                $group: {
                    _id: null,
                    totalWorkouts: { $sum: 1 },
                    totalDuration: { $sum: '$duration' },
                    totalXP: { $sum: '$xpEarned.total' },
                    totalCalories: { $sum: '$performanceMetrics.caloriesBurned' },
                    avgDuration: { $avg: '$duration' },
                },
            },
        ]);

        // Get daily breakdown
        const dailyStats = await WorkoutLog.aggregate([
            {
                $match: {
                    user: userId,
                    status: 'completed',
                    completionTime: { $gte: startDate },
                },
            },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$completionTime' } },
                    workouts: { $sum: 1 },
                    xp: { $sum: '$xpEarned.total' },
                    calories: { $sum: '$performanceMetrics.caloriesBurned' },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        return {
            summary: stats[0] || {
                totalWorkouts: 0,
                totalDuration: 0,
                totalXP: 0,
                totalCalories: 0,
                avgDuration: 0,
            },
            daily: dailyStats,
            period,
        };
    },
};

module.exports = workoutLogService;
