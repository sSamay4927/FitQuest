/**
 * Workout Service
 * Business logic for workout management
 */

const Workout = require('../models/Workout.model');
const Exercise = require('../models/Exercise.model');
const { ApiError } = require('../middleware/error.middleware');

const workoutService = {
    /**
     * Get all workouts with filters
     */
    getWorkouts: async (filters = {}, pagination = {}) => {
        const {
            category,
            difficulty,
            duration,
            muscleGroup,
            equipment,
            search,
            isPublic = true,
            createdBy,
        } = filters;

        const { page = 1, limit = 12, sort = '-rating.average' } = pagination;

        const query = { isPublic };

        if (category) query.category = category;
        if (difficulty) query.difficulty = difficulty;
        if (muscleGroup) query.targetMuscleGroups = muscleGroup;
        if (equipment) query.equipment = equipment;
        if (createdBy) query.createdBy = createdBy;

        if (duration) {
            const [min, max] = duration.split('-').map(Number);
            query.estimatedDuration = { $gte: min, $lte: max || 120 };
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { 'retroTheme.questName': { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (page - 1) * limit;

        const [workouts, total] = await Promise.all([
            Workout.find(query)
                .populate('exercises.exercise', 'name category muscleGroups primaryMuscle difficulty pixelArtRef gifUrl thumbnailUrl instructions tips')
                .select('-exercises.notes')
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Workout.countDocuments(query),
        ]);

        return {
            workouts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        };
    },

    /**
     * Get workout by ID
     */
    getWorkoutById: async (workoutId) => {
        const workout = await Workout.findById(workoutId)
            .populate('exercises.exercise')
            .populate('createdBy', 'username avatar retroProfile.level');

        if (!workout) {
            throw new ApiError(404, 'Quest not found in the realm!');
        }

        return workout;
    },

    /**
     * Create new workout
     */
    createWorkout: async (userId, workoutData) => {
        const workout = new Workout({
            ...workoutData,
            createdBy: userId,
        });

        // Calculate estimated duration and calories
        await workout.calculateEstimates();
        await workout.save();

        return workout;
    },

    /**
     * Update workout
     */
    updateWorkout: async (workoutId, userId, updateData) => {
        const workout = await Workout.findById(workoutId);

        if (!workout) {
            throw new ApiError(404, 'Quest not found!');
        }

        if (workout.createdBy.toString() !== userId.toString() && !workout.isSystemWorkout) {
            throw new ApiError(403, 'You cannot modify this quest!');
        }

        Object.assign(workout, updateData);
        await workout.calculateEstimates();
        await workout.save();

        return workout;
    },

    /**
     * Delete workout
     */
    deleteWorkout: async (workoutId, userId) => {
        const workout = await Workout.findById(workoutId);

        if (!workout) {
            throw new ApiError(404, 'Quest not found!');
        }

        if (workout.createdBy.toString() !== userId.toString()) {
            throw new ApiError(403, 'You cannot delete this quest!');
        }

        await workout.deleteOne();
        return { message: 'Quest deleted successfully!' };
    },

    /**
     * Get featured/recommended workouts
     */
    getFeaturedWorkouts: async (userId = null, limit = 6) => {
        // Get top rated workouts
        const featured = await Workout.find({ isPublic: true, isFeatured: true })
            .populate('exercises.exercise', 'name pixelArtRef gifUrl')
            .select('name description category difficulty estimatedDuration retroTheme rating thumbnail')
            .sort('-rating.average')
            .limit(limit);

        return featured;
    },

    /**
     * Get workout categories with counts
     */
    getCategories: async () => {
        const categories = await Workout.aggregate([
            { $match: { isPublic: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        return categories.map((c) => ({
            name: c._id,
            count: c.count,
            icon: getCategoryIcon(c._id),
        }));
    },

    /**
     * Rate a workout
     */
    rateWorkout: async (workoutId, userId, rating) => {
        const workout = await Workout.findById(workoutId);

        if (!workout) {
            throw new ApiError(404, 'Quest not found!');
        }

        // Simple rating update (could be enhanced with user-specific ratings)
        const currentTotal = workout.rating.average * workout.rating.count;
        workout.rating.count += 1;
        workout.rating.average = (currentTotal + rating) / workout.rating.count;

        await workout.save();

        return {
            rating: workout.rating,
            message: 'Thanks for rating this quest!',
        };
    },
};

// Helper function for category icons
function getCategoryIcon(category) {
    const icons = {
        Strength: '💪',
        Cardio: '🏃',
        HIIT: '⚡',
        Flexibility: '🧘',
        'Full Body': '🦸',
        'Upper Body': '💪',
        'Lower Body': '🦵',
        Core: '🎯',
        Recovery: '💤',
    };
    return icons[category] || '🏋️';
}

module.exports = workoutService;
