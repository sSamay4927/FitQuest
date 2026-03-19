/**
 * Subscription Model
 * Premium tier management
 */

const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
        },
        tier: {
            type: String,
            enum: ['free', 'adventurer', 'champion', 'legend'],
            default: 'free',
        },
        stripeCustomerId: String,
        stripeSubscriptionId: String,
        stripePriceId: String,
        status: {
            type: String,
            enum: ['active', 'canceled', 'past_due', 'incomplete', 'trialing'],
            default: 'active',
        },
        currentPeriodStart: Date,
        currentPeriodEnd: Date,
        cancelAtPeriodEnd: {
            type: Boolean,
            default: false,
        },
        // Features by tier
        features: {
            maxWorkoutSaves: { type: Number, default: 5 },
            maxCustomFoods: { type: Number, default: 10 },
            advancedAnalytics: { type: Boolean, default: false },
            customWorkouts: { type: Boolean, default: false },
            prioritySupport: { type: Boolean, default: false },
            noAds: { type: Boolean, default: false },
            exclusiveContent: { type: Boolean, default: false },
            trainerAccess: { type: Boolean, default: false },
        },
        // Retro perks
        retroPerks: {
            exclusiveBadges: [String],
            bonusXPMultiplier: { type: Number, default: 1 },
            specialItems: [String],
            customTitle: String,
        },
        // Payment history
        payments: [
            {
                stripePaymentId: String,
                amount: Number,
                currency: { type: String, default: 'usd' },
                status: String,
                createdAt: { type: Date, default: Date.now },
            },
        ],
    },
    { timestamps: true }
);

// Define tier configurations
subscriptionSchema.statics.TIER_CONFIG = {
    free: {
        price: 0,
        maxWorkoutSaves: 5,
        maxCustomFoods: 10,
        advancedAnalytics: false,
        customWorkouts: false,
        prioritySupport: false,
        noAds: false,
        exclusiveContent: false,
        trainerAccess: false,
        bonusXPMultiplier: 1,
        displayName: '🆓 Free',
    },
    adventurer: {
        price: 999, // $9.99
        maxWorkoutSaves: 25,
        maxCustomFoods: 50,
        advancedAnalytics: true,
        customWorkouts: true,
        prioritySupport: false,
        noAds: true,
        exclusiveContent: false,
        trainerAccess: false,
        bonusXPMultiplier: 1.25,
        displayName: '⚔️ Adventurer',
    },
    champion: {
        price: 1999, // $19.99
        maxWorkoutSaves: 100,
        maxCustomFoods: 200,
        advancedAnalytics: true,
        customWorkouts: true,
        prioritySupport: true,
        noAds: true,
        exclusiveContent: true,
        trainerAccess: false,
        bonusXPMultiplier: 1.5,
        displayName: '🏆 Champion',
    },
    legend: {
        price: 2999, // $29.99
        maxWorkoutSaves: -1, // Unlimited
        maxCustomFoods: -1,
        advancedAnalytics: true,
        customWorkouts: true,
        prioritySupport: true,
        noAds: true,
        exclusiveContent: true,
        trainerAccess: true,
        bonusXPMultiplier: 2,
        displayName: '👑 Legend',
    },
};

// Update features based on tier
subscriptionSchema.pre('save', function (next) {
    const config = this.constructor.TIER_CONFIG[this.tier];
    if (config) {
        this.features = {
            maxWorkoutSaves: config.maxWorkoutSaves,
            maxCustomFoods: config.maxCustomFoods,
            advancedAnalytics: config.advancedAnalytics,
            customWorkouts: config.customWorkouts,
            prioritySupport: config.prioritySupport,
            noAds: config.noAds,
            exclusiveContent: config.exclusiveContent,
            trainerAccess: config.trainerAccess,
        };
        this.retroPerks.bonusXPMultiplier = config.bonusXPMultiplier;
    }
    next();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
