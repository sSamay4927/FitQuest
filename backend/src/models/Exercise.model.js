/**
 * Exercise Model
 * Individual exercise definitions with instructions and pixel art references
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const exerciseSchema = new Schema({
    name: {
        type: String,
        required: [true, 'Exercise name is required'],
        trim: true,
        maxlength: 100,
    },
    description: {
        type: String,
        maxlength: 500,
    },
    instructions: [{
        step: Number,
        text: String,
    }],

    // --- CATEGORIZATION ---
    category: {
        type: String,
        required: true,
        enum: ['strength', 'cardio', 'hiit', 'yoga', 'stretching', 'sports', 'rehabilitation', 'crossfit'],
    },
    muscleGroups: [{
        type: String,
        enum: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'full_body'],
    }],
    primaryMuscle: {
        type: String,
        enum: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'full_body'],
    },

    // --- EXERCISE PROPERTIES ---
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert'],
        default: 'beginner',
    },
    equipment: [{
        type: String,
        enum: ['none', 'dumbbells', 'barbell', 'kettlebell', 'resistance_bands', 'pull_up_bar', 'bench', 'cable_machine', 'cardio_machine', 'yoga_mat', 'foam_roller'],
    }],
    exerciseType: {
        type: String,
        enum: ['reps', 'duration', 'distance'],
        default: 'reps',
    },

    // --- CALORIES & XP ---
    caloriesPerRep: {
        type: Number,
        default: 0.5,
    },
    caloriesPerMinute: {
        type: Number,
        default: 5,
    },
    xpPerSet: {
        type: Number,
        default: 10,
    },

    // --- MEDIA ---
    videoUrl: String,
    thumbnailUrl: String,
    gifUrl: String,

    // --- RETRO ASSETS ---
    pixelArt: {
        spriteSheet: String, // URL to sprite sheet
        frameCount: { type: Number, default: 4 },
        animationSpeed: { type: Number, default: 200 }, // ms per frame
        iconEmoji: String, // Fallback emoji icon
    },

    // --- MEDIA SOURCE METADATA ---
    media: {
        gifUrl: String,
        source: { type: String, enum: ['exercisedb', 'wger', 'manual', 'kaggle'], default: 'manual' },
        sourceId: String,
        license: { type: String, default: 'CC0' },
    },

    // --- TIPS & NOTES ---
    tips: [String],
    commonMistakes: [String],
    safetyWarnings: [String],

    // --- METADATA ---
    isPublic: {
        type: Boolean,
        default: true,
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
    },

}, {
    timestamps: true,
});

// --- INDEXES ---
exerciseSchema.index({ name: 'text', description: 'text' });
exerciseSchema.index({ category: 1 });
exerciseSchema.index({ muscleGroups: 1 });
exerciseSchema.index({ difficulty: 1 });
exerciseSchema.index({ equipment: 1 });

// --- VIRTUALS ---
exerciseSchema.virtual('displayIcon').get(function () {
    const categoryIcons = {
        strength: '💪',
        cardio: '🏃',
        hiit: '⚡',
        yoga: '🧘',
        stretching: '🌊',
        sports: '⚽',
        rehabilitation: '❤️‍🩹',
        crossfit: '🏋️',
    };
    return this.pixelArt?.iconEmoji || categoryIcons[this.category] || '🎯';
});

module.exports = mongoose.model('Exercise', exerciseSchema);
