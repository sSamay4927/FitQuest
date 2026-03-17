/**
 * Challenge Model
 * Time-bounded competitive challenges
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const participantSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    score: {
        type: Number,
        default: 0,
    },
    rank: {
        type: Number,
        default: 0,
    },
    joinedAt: {
        type: Date,
        default: Date.now,
    },
    lastUpdate: {
        type: Date,
        default: Date.now,
    },
    // Detailed metrics for different challenge types
    metrics: {
        calories: { type: Number, default: 0 },
        hydrationScore: { type: Number, default: 0 },
        proteinGrams: { type: Number, default: 0 },
        workoutMinutes: { type: Number, default: 0 },
        setsCompleted: { type: Number, default: 0 },
    },
});

const challengeSchema = new Schema({
    // Challenge identification
    name: {
        type: String,
        required: true,
        maxlength: 100,
    },
    description: {
        type: String,
        maxlength: 500,
    },

    // Challenge type and duration
    type: {
        type: String,
        enum: ['sprint', 'hourly', 'daily', 'weekly'],
        required: true,
    },
    duration: {
        type: Number, // in minutes
        required: true,
    },

    // What metric is being competed on
    metric: {
        type: String,
        enum: ['calories', 'hydration', 'protein', 'workout_volume', 'consistency', 'composite'],
        required: true,
    },

    // Time bounds
    startTime: {
        type: Date,
        required: true,
    },
    endTime: {
        type: Date,
        required: true,
    },

    // Status
    status: {
        type: String,
        enum: ['scheduled', 'live', 'completed', 'cancelled'],
        default: 'scheduled',
    },

    // Participants
    participants: [participantSchema],

    // Limits
    maxParticipants: {
        type: Number,
        default: 50,
    },
    minParticipants: {
        type: Number,
        default: 2,
    },

    // Visibility
    isPublic: {
        type: Boolean,
        default: true,
    },

    // Creator (for private challenges)
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
    },

    // Rewards
    xpReward: {
        first: { type: Number, default: 100 },
        second: { type: Number, default: 50 },
        third: { type: Number, default: 25 },
        participation: { type: Number, default: 10 },
    },

    // Retro theme
    retroTheme: {
        icon: { type: String, default: '⚔️' },
        title: { type: String, default: 'Battle Arena' },
        color: { type: String, default: '#ff6b6b' },
    },

    // Results (populated after completion)
    results: {
        winner: { type: Schema.Types.ObjectId, ref: 'User' },
        topThree: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        totalParticipants: Number,
        completedAt: Date,
    },
}, {
    timestamps: true,
});

// Indexes for efficient queries
challengeSchema.index({ status: 1, startTime: 1 });
challengeSchema.index({ type: 1, status: 1 });
challengeSchema.index({ 'participants.user': 1 });
challengeSchema.index({ endTime: 1 });

// Virtual for time remaining
challengeSchema.virtual('timeRemaining').get(function () {
    if (this.status !== 'live') return null;
    const now = new Date();
    return Math.max(0, this.endTime - now);
});

// Virtual for participant count
challengeSchema.virtual('participantCount').get(function () {
    return this.participants?.length || 0;
});

// Methods

/**
 * Add participant to challenge
 */
challengeSchema.methods.addParticipant = function (userId) {
    if (this.participants.find(p => p.user.toString() === userId.toString())) {
        throw new Error('Already in this challenge');
    }
    if (this.participants.length >= this.maxParticipants) {
        throw new Error('Challenge is full');
    }

    this.participants.push({
        user: userId,
        score: 0,
        rank: this.participants.length + 1,
        joinedAt: new Date(),
    });

    return this;
};

/**
 * Update participant score and recalculate ranks
 */
challengeSchema.methods.updateScore = function (userId, newScore, metrics = {}) {
    const participant = this.participants.find(p => p.user.toString() === userId.toString());
    if (!participant) {
        throw new Error('Participant not found');
    }

    const oldRank = participant.rank;
    participant.score = newScore;
    participant.lastUpdate = new Date();

    // Update individual metrics
    if (metrics.calories !== undefined) participant.metrics.calories = metrics.calories;
    if (metrics.hydrationScore !== undefined) participant.metrics.hydrationScore = metrics.hydrationScore;
    if (metrics.proteinGrams !== undefined) participant.metrics.proteinGrams = metrics.proteinGrams;
    if (metrics.workoutMinutes !== undefined) participant.metrics.workoutMinutes = metrics.workoutMinutes;
    if (metrics.setsCompleted !== undefined) participant.metrics.setsCompleted = metrics.setsCompleted;

    // Recalculate all ranks
    this.recalculateRanks();

    const newRank = participant.rank;
    return { oldRank, newRank, rankChanged: oldRank !== newRank };
};

/**
 * Recalculate ranks based on scores
 */
challengeSchema.methods.recalculateRanks = function () {
    // Sort by score descending
    const sorted = [...this.participants].sort((a, b) => b.score - a.score);

    // Assign ranks (handle ties)
    let currentRank = 1;
    for (let i = 0; i < sorted.length; i++) {
        if (i > 0 && sorted[i].score < sorted[i - 1].score) {
            currentRank = i + 1;
        }
        const participant = this.participants.find(p => p.user.toString() === sorted[i].user.toString());
        if (participant) {
            participant.rank = currentRank;
        }
    }
};

/**
 * Get leaderboard
 */
challengeSchema.methods.getLeaderboard = function (limit = 20) {
    return [...this.participants]
        .sort((a, b) => a.rank - b.rank)
        .slice(0, limit)
        .map(p => ({
            userId: p.user,
            score: p.score,
            rank: p.rank,
            metrics: p.metrics,
            lastUpdate: p.lastUpdate,
        }));
};

/**
 * Complete the challenge and determine winners
 */
challengeSchema.methods.complete = function () {
    this.status = 'completed';
    this.recalculateRanks();

    const sorted = [...this.participants].sort((a, b) => a.rank - b.rank);

    this.results = {
        winner: sorted[0]?.user,
        topThree: sorted.slice(0, 3).map(p => p.user),
        totalParticipants: this.participants.length,
        completedAt: new Date(),
    };

    return this.results;
};

// Static methods

/**
 * Get active challenges
 */
challengeSchema.statics.getActive = function () {
    return this.find({ status: 'live' }).sort({ endTime: 1 });
};

/**
 * Get upcoming challenges
 */
challengeSchema.statics.getUpcoming = function () {
    return this.find({
        status: 'scheduled',
        startTime: { $gt: new Date() }
    }).sort({ startTime: 1 });
};

/**
 * Start due challenges
 */
challengeSchema.statics.startDueChallenges = async function () {
    const now = new Date();
    const challenges = await this.find({
        status: 'scheduled',
        startTime: { $lte: now },
    });

    for (const challenge of challenges) {
        if (challenge.participants.length >= challenge.minParticipants) {
            challenge.status = 'live';
            await challenge.save();
        }
    }

    return challenges.filter(c => c.status === 'live');
};

/**
 * Complete ended challenges
 */
challengeSchema.statics.completeEndedChallenges = async function () {
    const now = new Date();
    const challenges = await this.find({
        status: 'live',
        endTime: { $lte: now },
    });

    for (const challenge of challenges) {
        challenge.complete();
        await challenge.save();
    }

    return challenges;
};

module.exports = mongoose.model('Challenge', challengeSchema);
