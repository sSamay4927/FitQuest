/**
 * Workout Log Model
 * Records of completed workouts with performance data
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const workoutLogSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    workout: {
        type: Schema.Types.ObjectId,
        ref: 'Workout',
        required: true,
    },

    // --- STATUS ---
    status: {
        type: String,
        enum: ['in-progress', 'completed', 'abandoned'],
        default: 'in-progress',
    },

    // --- TIMING ---
    startTime: {
        type: Date,
        default: Date.now,
    },
    completionTime: {
        type: Date,
    },
    // Legacy field aliases
    startedAt: {
        type: Date,
    },
    completedAt: {
        type: Date,
    },
    duration: {
        type: Number, // minutes
    },

    // --- EXERCISES PERFORMED ---
    exercisesPerformed: [{
        exercise: {
            type: Schema.Types.ObjectId,
            ref: 'Exercise',
            required: true,
        },
        sets: [{
            setNumber: Number,
            reps: Number,
            weight: Number, // kg or lbs based on user preference
            duration: Number, // seconds
            distance: Number, // meters
            restTime: Number, // seconds
            isPersonalRecord: Boolean,
            completed: {
                type: Boolean,
                default: true,
            },
            notes: String,
        }],
        completed: {
            type: Boolean,
            default: false,
        },
        totalVolume: Number, // Total weight moved (sets * reps * weight)
        personalRecord: {
            type: Boolean,
            default: false,
        },
        prType: String, // 'weight', 'reps', 'duration'
    }],

    // --- PERFORMANCE METRICS ---
    caloriesBurned: {
        type: Number,
        default: 0,
    },
    averageHeartRate: Number,
    maxHeartRate: Number,

    // --- XP & REWARDS ---
    xpEarned: {
        type: Number,
        default: 0,
    },
    bonusXP: {
        type: Number,
        default: 0,
    },
    xpBreakdown: {
        baseXP: Number,
        durationBonus: Number,
        streakBonus: Number,
        prBonus: Number,
        questBonus: Number,
    },

    // --- RETRO THEME ---
    comboMultiplier: {
        type: Number,
        default: 1,
    },
    maxCombo: {
        type: Number,
        default: 0,
    },
    bossDefeated: {
        type: Boolean,
        default: false,
    },
    itemsEarned: [{
        itemId: { type: Schema.Types.ObjectId, ref: 'Item' },
        quantity: Number,
    }],
    questProgress: [{
        questId: { type: Schema.Types.ObjectId, ref: 'Quest' },
        progressAdded: Number,
    }],

    // --- USER FEEDBACK ---
    rating: {
        type: Number,
        min: 1,
        max: 5,
    },
    feeling: {
        type: String,
        enum: ['exhausted', 'tired', 'good', 'great', 'unstoppable'],
    },
    notes: String,

    // --- LOCATION ---
    location: {
        type: {
            type: String,
            enum: ['Point'],
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
        },
        name: String,
    },

    // --- STATUS ---
    isComplete: {
        type: Boolean,
        default: true,
    },
    skippedExercises: [{
        type: Schema.Types.ObjectId,
        ref: 'Exercise',
    }],

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// --- INDEXES ---
workoutLogSchema.index({ user: 1, completedAt: -1 });
workoutLogSchema.index({ user: 1, workout: 1 });
workoutLogSchema.index({ completedAt: -1 });
workoutLogSchema.index({ xpEarned: -1 });

// --- VIRTUALS ---
workoutLogSchema.virtual('totalSetsCompleted').get(function () {
    let total = 0;
    this.exercisesPerformed?.forEach(ex => {
        total += ex.sets?.filter(s => s.completed).length || 0;
    });
    return total;
});

workoutLogSchema.virtual('totalRepsCompleted').get(function () {
    let total = 0;
    this.exercisesPerformed?.forEach(ex => {
        ex.sets?.forEach(s => {
            if (s.completed && s.reps) {
                total += s.reps;
            }
        });
    });
    return total;
});

workoutLogSchema.virtual('totalVolume').get(function () {
    let total = 0;
    this.exercisesPerformed?.forEach(ex => {
        ex.sets?.forEach(s => {
            if (s.completed && s.reps && s.weight) {
                total += s.reps * s.weight;
            }
        });
    });
    return total;
});

workoutLogSchema.virtual('personalRecordCount').get(function () {
    return this.exercisesPerformed?.filter(ex => ex.personalRecord).length || 0;
});

// --- STATIC METHODS ---

/**
 * Get user's workout stats for a date range
 */
workoutLogSchema.statics.getUserStats = async function (userId, startDate, endDate) {
    return this.aggregate([
        {
            $match: {
                user: new mongoose.Types.ObjectId(userId),
                completedAt: { $gte: startDate, $lte: endDate },
                isComplete: true,
            },
        },
        {
            $group: {
                _id: null,
                totalWorkouts: { $sum: 1 },
                totalDuration: { $sum: '$duration' },
                totalCalories: { $sum: '$caloriesBurned' },
                totalXP: { $sum: '$xpEarned' },
                averageDuration: { $avg: '$duration' },
                averageRating: { $avg: '$rating' },
            },
        },
    ]);
};

/**
 * Get personal records for a user
 */
workoutLogSchema.statics.getPersonalRecords = async function (userId) {
    return this.find({
        user: userId,
        'exercisesPerformed.personalRecord': true,
    })
        .populate('exercisesPerformed.exercise', 'name category')
        .sort({ completedAt: -1 })
        .limit(10);
};

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
