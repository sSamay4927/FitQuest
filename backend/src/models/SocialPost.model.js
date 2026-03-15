/**
 * Social Post Model
 * Community posts and interactions
 */

const mongoose = require('mongoose');

const socialPostSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        type: {
            type: String,
            enum: ['workout_complete', 'achievement', 'milestone', 'progress', 'custom'],
            default: 'custom',
        },
        content: {
            type: String,
            required: true,
            maxLength: 500,
        },
        // Auto-generated content for workout/achievement posts
        metadata: {
            workoutId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout' },
            workoutLogId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutLog' },
            achievementId: String,
            xpEarned: Number,
            streak: Number,
        },
        // Media
        image: String,
        // Retro theme
        retroEmoji: {
            type: String,
            default: '⚔️',
        },
        // Engagement
        likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        comments: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                content: { type: String, maxLength: 200 },
                createdAt: { type: Date, default: Date.now },
            },
        ],
        // Visibility
        isPublic: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

// Indexes
socialPostSchema.index({ user: 1, createdAt: -1 });
socialPostSchema.index({ type: 1, createdAt: -1 });
socialPostSchema.index({ createdAt: -1 });

// Virtual for like count
socialPostSchema.virtual('likeCount').get(function () {
    return this.likes.length;
});

socialPostSchema.virtual('commentCount').get(function () {
    return this.comments.length;
});

socialPostSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('SocialPost', socialPostSchema);
