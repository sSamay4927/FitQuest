/**
 * League Model
 * Weekly competitive leagues with promotion/demotion
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const memberSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    rank: {
        type: Number,
        default: 0,
    },
    // Composite score components
    scores: {
        workoutConsistency: { type: Number, default: 0 },   // 30%
        nutritionAccuracy: { type: Number, default: 0 },    // 25%
        hydrationScore: { type: Number, default: 0 },       // 20%
        challengeWins: { type: Number, default: 0 },        // 15%
        streakIntegrity: { type: Number, default: 0 },      // 10%
    },
    compositeScore: {
        type: Number,
        default: 0,
    },
    // Weekly activity tracking
    weeklyStats: {
        workoutsCompleted: { type: Number, default: 0 },
        workoutsTarget: { type: Number, default: 5 },
        mealsLogged: { type: Number, default: 0 },
        waterLogs: { type: Number, default: 0 },
        challengesWon: { type: Number, default: 0 },
        challengesParticipated: { type: Number, default: 0 },
        currentStreak: { type: Number, default: 0 },
    },
    joinedAt: {
        type: Date,
        default: Date.now,
    },
    lastActivityAt: {
        type: Date,
        default: Date.now,
    },
    // Promotion/demotion result
    weekResult: {
        type: String,
        enum: ['promoted', 'demoted', 'stayed', 'pending'],
        default: 'pending',
    },
});

const leagueSchema = new Schema({
    // League identification
    name: {
        type: String,
        required: true,
    },

    // Tier system
    tier: {
        type: String,
        enum: ['bronze', 'silver', 'gold', 'elite'],
        required: true,
    },
    tierOrder: {
        type: Number,
        required: true,
        default: function () {
            const tierMap = { bronze: 1, silver: 2, gold: 3, elite: 4 };
            return tierMap[this.tier] || 1;
        },
    },

    // Week tracking
    week: {
        type: Number,
        required: true,
    },
    year: {
        type: Number,
        required: true,
    },

    // Time bounds
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        required: true,
    },

    // Status
    status: {
        type: String,
        enum: ['active', 'completed', 'processing'],
        default: 'active',
    },

    // Members
    members: [memberSchema],

    // League settings
    settings: {
        maxMembers: { type: Number, default: 20 },
        promotionZone: { type: Number, default: 3 },  // Top N get promoted
        demotionZone: { type: Number, default: 3 },   // Bottom N get demoted
        safeZone: { type: Number, default: 14 },      // Middle players stay
    },

    // Scoring weights (should sum to 1.0)
    scoringWeights: {
        workoutConsistency: { type: Number, default: 0.30 },
        nutritionAccuracy: { type: Number, default: 0.25 },
        hydrationScore: { type: Number, default: 0.20 },
        challengeWins: { type: Number, default: 0.15 },
        streakIntegrity: { type: Number, default: 0.10 },
    },

    // Retro theming
    retroTheme: {
        icon: {
            type: String,
            default: function () {
                const icons = { bronze: '🥉', silver: '🥈', gold: '🥇', elite: '👑' };
                return icons[this.tier] || '🏆';
            },
        },
        color: {
            type: String,
            default: function () {
                const colors = {
                    bronze: '#cd7f32',
                    silver: '#c0c0c0',
                    gold: '#ffd700',
                    elite: '#9b59b6'
                };
                return colors[this.tier] || '#ffd700';
            },
        },
    },

    // Results after week ends
    results: {
        promoted: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        demoted: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        completedAt: Date,
    },
}, {
    timestamps: true,
});

// Indexes
leagueSchema.index({ tier: 1, week: 1, year: 1 });
leagueSchema.index({ status: 1 });
leagueSchema.index({ 'members.user': 1 });

// Methods

/**
 * Calculate composite score for a member
 */
leagueSchema.methods.calculateCompositeScore = function (member) {
    const weights = this.scoringWeights;

    // Normalize individual scores to 0-100 scale
    const workoutScore = Math.min(100, (member.weeklyStats.workoutsCompleted / member.weeklyStats.workoutsTarget) * 100);
    const nutritionScore = member.scores.nutritionAccuracy;
    const hydrationScore = member.scores.hydrationScore;
    const challengeScore = member.weeklyStats.challengesWon > 0
        ? Math.min(100, (member.weeklyStats.challengesWon / member.weeklyStats.challengesParticipated) * 100 + 20)
        : 0;
    const streakScore = Math.min(100, member.weeklyStats.currentStreak * 14.3); // 7-day streak = 100

    // Update individual scores
    member.scores.workoutConsistency = workoutScore;
    member.scores.nutritionAccuracy = nutritionScore;
    member.scores.hydrationScore = hydrationScore;
    member.scores.challengeWins = challengeScore;
    member.scores.streakIntegrity = streakScore;

    // Calculate weighted composite
    member.compositeScore =
        workoutScore * weights.workoutConsistency +
        nutritionScore * weights.nutritionAccuracy +
        hydrationScore * weights.hydrationScore +
        challengeScore * weights.challengeWins +
        streakScore * weights.streakIntegrity;

    return member.compositeScore;
};

/**
 * Update all member scores and recalculate ranks
 */
leagueSchema.methods.recalculateAllScores = function () {
    // Calculate composite scores for all members
    this.members.forEach(member => {
        this.calculateCompositeScore(member);
    });

    // Sort and assign ranks
    const sorted = [...this.members].sort((a, b) => b.compositeScore - a.compositeScore);

    let currentRank = 1;
    for (let i = 0; i < sorted.length; i++) {
        if (i > 0 && sorted[i].compositeScore < sorted[i - 1].compositeScore) {
            currentRank = i + 1;
        }
        const member = this.members.find(m => m.user.toString() === sorted[i].user.toString());
        if (member) {
            member.rank = currentRank;
        }
    }
};

/**
 * Determine promotion/demotion zones
 */
leagueSchema.methods.determineZones = function () {
    const totalMembers = this.members.length;
    const promoZone = this.settings.promotionZone;
    const demoZone = this.settings.demotionZone;

    this.members.forEach(member => {
        if (member.rank <= promoZone && this.tier !== 'elite') {
            member.weekResult = 'promoted';
        } else if (member.rank > totalMembers - demoZone && this.tier !== 'bronze') {
            member.weekResult = 'demoted';
        } else {
            member.weekResult = 'stayed';
        }
    });
};

/**
 * Get leaderboard
 */
leagueSchema.methods.getLeaderboard = function () {
    return [...this.members]
        .sort((a, b) => a.rank - b.rank)
        .map(m => ({
            userId: m.user,
            rank: m.rank,
            compositeScore: m.compositeScore,
            scores: m.scores,
            weeklyStats: m.weeklyStats,
            weekResult: m.weekResult,
        }));
};

/**
 * Complete the league week
 */
leagueSchema.methods.complete = function () {
    this.recalculateAllScores();
    this.determineZones();

    this.results = {
        promoted: this.members.filter(m => m.weekResult === 'promoted').map(m => m.user),
        demoted: this.members.filter(m => m.weekResult === 'demoted').map(m => m.user),
        completedAt: new Date(),
    };

    this.status = 'completed';
    return this.results;
};

/**
 * Add member to league
 */
leagueSchema.methods.addMember = function (userId) {
    if (this.members.find(m => m.user.toString() === userId.toString())) {
        throw new Error('Already in this league');
    }
    if (this.members.length >= this.settings.maxMembers) {
        throw new Error('League is full');
    }

    this.members.push({
        user: userId,
        rank: this.members.length + 1,
    });

    return this;
};

/**
 * Update member activity
 */
leagueSchema.methods.updateMemberActivity = function (userId, activityType, value = 1) {
    const member = this.members.find(m => m.user.toString() === userId.toString());
    if (!member) return null;

    member.lastActivityAt = new Date();

    switch (activityType) {
        case 'workout':
            member.weeklyStats.workoutsCompleted += value;
            break;
        case 'meal':
            member.weeklyStats.mealsLogged += value;
            break;
        case 'water':
            member.weeklyStats.waterLogs += value;
            break;
        case 'challenge_win':
            member.weeklyStats.challengesWon += value;
            member.weeklyStats.challengesParticipated += value;
            break;
        case 'challenge_participate':
            member.weeklyStats.challengesParticipated += value;
            break;
        case 'streak':
            member.weeklyStats.currentStreak = value;
            break;
        case 'hydration_score':
            member.scores.hydrationScore = value;
            break;
        case 'nutrition_accuracy':
            member.scores.nutritionAccuracy = value;
            break;
    }

    // Recalculate scores
    this.recalculateAllScores();

    return member;
};

// Static methods

/**
 * Get current week number
 */
leagueSchema.statics.getCurrentWeek = function () {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now - start;
    const oneWeek = 604800000; // milliseconds in a week
    return Math.ceil(diff / oneWeek);
};

/**
 * Get active leagues
 */
leagueSchema.statics.getActiveLeagues = function () {
    return this.find({ status: 'active' }).sort({ tierOrder: -1 });
};

/**
 * Get user's current league
 */
leagueSchema.statics.getUserLeague = function (userId) {
    return this.findOne({
        status: 'active',
        'members.user': userId,
    });
};

/**
 * Create leagues for new week
 */
leagueSchema.statics.createWeeklyLeagues = async function () {
    const week = this.getCurrentWeek();
    const year = new Date().getFullYear();

    const tiers = ['bronze', 'silver', 'gold', 'elite'];
    const leagues = [];

    for (const tier of tiers) {
        // Check if league already exists
        const existing = await this.findOne({ tier, week, year });
        if (!existing) {
            const startDate = new Date();
            startDate.setHours(0, 0, 0, 0);
            startDate.setDate(startDate.getDate() - startDate.getDay() + 1); // Monday

            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 6); // Sunday
            endDate.setHours(23, 59, 59, 999);

            const league = new this({
                name: `${tier.charAt(0).toUpperCase() + tier.slice(1)} League - Week ${week}`,
                tier,
                tierOrder: tiers.indexOf(tier) + 1,
                week,
                year,
                startDate,
                endDate,
            });

            leagues.push(await league.save());
        }
    }

    return leagues;
};

module.exports = mongoose.model('League', leagueSchema);
