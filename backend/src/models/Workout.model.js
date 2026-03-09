/**
 * Workout Model
 * Workout templates combining multiple exercises
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const workoutSchema = new Schema({
    name: {
        type: String,
        required: [true, 'Workout name is required'],
        trim: true,
        maxlength: 100,
    },
    description: {
        type: String,
        maxlength: 500,
    },

    // --- CATEGORIZATION ---
    category: {
        type: String,
        required: true,
        enum: ['strength', 'cardio', 'hiit', 'yoga', 'stretching', 'sports', 'rehabilitation', 'crossfit', 'mixed'],
    },
    difficulty: {
        type: String,
        required: true,
        enum: ['beginner', 'intermediate', 'advanced', 'expert'],
        default: 'beginner',
    },

    // --- WORKOUT CONTENT ---
    exercises: [{
        exercise: {
            type: Schema.Types.ObjectId,
            ref: 'Exercise',
            required: true,
        },
        order: {
            type: Number,
            required: true,
        },
        sets: {
            type: Number,
            required: true,
            min: 1,
            max: 20,
        },
        reps: {
            type: Number,
            min: 1,
            max: 100,
        },
        duration: {
            type: Number, // seconds
            min: 1,
        },
        restBetweenSets: {
            type: Number, // seconds
            default: 60,
        },
        notes: String,
    }],

    // --- TIME ESTIMATES ---
    estimatedDuration: {
        type: Number, // minutes
        required: true,
        min: 5,
        max: 180,
    },
    warmupDuration: {
        type: Number,
        default: 5,
    },
    cooldownDuration: {
        type: Number,
        default: 5,
    },

    // --- EQUIPMENT ---
    equipment: [{
        type: String,
        enum: ['none', 'dumbbells', 'barbell', 'kettlebell', 'resistance_bands', 'pull_up_bar', 'bench', 'cable_machine', 'cardio_machine', 'yoga_mat', 'foam_roller'],
    }],

    // --- CALORIES & XP ---
    estimatedCaloriesBurned: {
        type: Number,
        default: 0,
    },
    xpReward: {
        type: Number,
        default: 100,
    },

    // --- RETRO THEME ---
    retroTheme: {
        questName: String, // e.g., "Strength Forest Challenge"
        bossName: String, // e.g., "Iron Golem"
        locationId: String, // World map location
        victoryMessage: String, // Displayed on completion
        defeatBoss: {
            type: Boolean,
            default: false,
        },
        spriteSheet: String,
        backgroundMusic: String,
    },

    // --- MEDIA ---
    thumbnailUrl: String,
    previewVideoUrl: String,

    // --- TARGETING ---
    targetMuscleGroups: [{
        type: String,
        enum: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'full_body'],
    }],
    fitnessGoals: [{
        type: String,
        enum: ['weight_loss', 'muscle_gain', 'endurance', 'maintenance', 'rehabilitation'],
    }],

    // --- OWNERSHIP ---
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
    },
    isPublic: {
        type: Boolean,
        default: true,
    },
    isTemplate: {
        type: Boolean,
        default: false,
    },
    isPremium: {
        type: Boolean,
        default: false,
    },

    // --- RATINGS ---
    ratings: [{
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        rating: { type: Number, min: 1, max: 5 },
        review: String,
        createdAt: { type: Date, default: Date.now },
    }],
    averageRating: {
        type: Number,
        default: 0,
    },
    totalRatings: {
        type: Number,
        default: 0,
    },

    // --- USAGE STATS ---
    completionCount: {
        type: Number,
        default: 0,
    },

    // --- TAGS ---
    tags: [String],

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// --- INDEXES ---
workoutSchema.index({ name: 'text', description: 'text', tags: 'text' });
workoutSchema.index({ category: 1 });
workoutSchema.index({ difficulty: 1 });
workoutSchema.index({ createdBy: 1 });
workoutSchema.index({ isPublic: 1, isTemplate: 1 });
workoutSchema.index({ averageRating: -1 });
workoutSchema.index({ completionCount: -1 });

// --- VIRTUALS ---
workoutSchema.virtual('exerciseCount').get(function () {
    return this.exercises?.length || 0;
});

workoutSchema.virtual('totalSets').get(function () {
    return this.exercises?.reduce((sum, ex) => sum + (ex.sets || 0), 0) || 0;
});

// --- METHODS ---

/**
 * Calculate estimated calories based on exercises
 */
workoutSchema.methods.calculateCalories = async function () {
    await this.populate('exercises.exercise');

    let totalCalories = 0;
    for (const ex of this.exercises) {
        if (ex.exercise) {
            if (ex.reps) {
                totalCalories += ex.sets * ex.reps * (ex.exercise.caloriesPerRep || 0.5);
            } else if (ex.duration) {
                totalCalories += ex.sets * (ex.duration / 60) * (ex.exercise.caloriesPerMinute || 5);
            }
        }
    }

    this.estimatedCaloriesBurned = Math.round(totalCalories);
    return this.estimatedCaloriesBurned;
};

/**
 * Update average rating
 */
workoutSchema.methods.updateAverageRating = function () {
    if (this.ratings.length === 0) {
        this.averageRating = 0;
        this.totalRatings = 0;
        return;
    }

    const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
    this.averageRating = Math.round((sum / this.ratings.length) * 10) / 10;
    this.totalRatings = this.ratings.length;
};

module.exports = mongoose.model('Workout', workoutSchema);
