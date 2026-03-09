/**
 * Exercise Controller
 * HTTP handlers for exercise management
 */

const Exercise = require('../models/Exercise.model');
const { asyncHandler, ApiError } = require('../middleware/error.middleware');

const exerciseController = {
    /**
     * Get all exercises with filters
     * GET /api/exercises
     */
    getExercises: asyncHandler(async (req, res) => {
        const {
            category,
            muscleGroup,
            difficulty,
            equipment,
            search,
            page = 1,
            limit = 20,
        } = req.query;

        const query = { isActive: true };

        if (category) query.category = category;
        if (muscleGroup) query.muscleGroups = muscleGroup;
        if (difficulty) query.difficulty = difficulty;
        if (equipment) query.equipment = equipment;

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (page - 1) * limit;

        const [exercises, total] = await Promise.all([
            Exercise.find(query)
                .select('name category muscleGroups difficulty equipment pixelArtRef caloriesPerRep xpPerRep gifUrl thumbnailUrl')
                .sort('name')
                .skip(skip)
                .limit(parseInt(limit)),
            Exercise.countDocuments(query),
        ]);

        res.json({
            success: true,
            data: {
                exercises,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit),
                },
            },
        });
    }),

    /**
     * Get exercise by ID
     * GET /api/exercises/:id
     */
    getExerciseById: asyncHandler(async (req, res) => {
        const exercise = await Exercise.findById(req.params.id);

        if (!exercise) {
            throw new ApiError(404, 'Exercise not found!');
        }

        res.json({
            success: true,
            data: { exercise },
        });
    }),

    /**
     * Get exercise categories
     * GET /api/exercises/categories
     */
    getCategories: asyncHandler(async (req, res) => {
        const categories = await Exercise.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        const categoryIcons = {
            Strength: '💪',
            Cardio: '🏃',
            Flexibility: '🧘',
            Balance: '⚖️',
            Plyometrics: '🦘',
            Mobility: '🔄',
        };

        res.json({
            success: true,
            data: {
                categories: categories.map((c) => ({
                    name: c._id,
                    count: c.count,
                    icon: categoryIcons[c._id] || '🏋️',
                })),
            },
        });
    }),

    /**
     * Get muscle groups
     * GET /api/exercises/muscle-groups
     */
    getMuscleGroups: asyncHandler(async (req, res) => {
        const muscleGroups = await Exercise.aggregate([
            { $match: { isActive: true } },
            { $unwind: '$muscleGroups' },
            { $group: { _id: '$muscleGroups', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        res.json({
            success: true,
            data: {
                muscleGroups: muscleGroups.map((m) => ({
                    name: m._id,
                    count: m.count,
                })),
            },
        });
    }),
};

module.exports = exerciseController;
