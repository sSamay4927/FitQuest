/**
 * Hydration Service
 * Dynamic hydration calculation and competitive scoring
 */

const User = require('../models/User.model');
const { emitToUser } = require('../config/socketManager');
const logger = require('../utils/logger');

// Mock temperature data (replace with weather API in production)
const getTemperature = async (location = 'default') => {
    // Simulate temperature between 20-35°C
    return 25 + Math.random() * 10;
};

/**
 * Calculate dynamic water target based on factors
 */
const calculateDailyTarget = async (userId, factors = {}) => {
    const user = await User.findById(userId);

    // Base calculation factors
    const weight = factors.weight || user?.bodyMetrics?.[0]?.weight || 70; // kg
    const temperature = factors.temperature || await getTemperature();
    const workoutMinutes = factors.workoutMinutes || 0;
    const steps = factors.steps || 0;
    const sodiumIntake = factors.sodiumIntake || 0; // mg

    // Base water requirement: 35ml per kg body weight
    let baseWater = weight * 35;

    // Temperature adjustment (+10% for every 5°C above 25°C)
    if (temperature > 25) {
        const tempBonus = Math.floor((temperature - 25) / 5) * 0.1;
        baseWater *= (1 + tempBonus);
    }

    // Workout adjustment (+500ml per 30 mins of exercise)
    baseWater += (workoutMinutes / 30) * 500;

    // Step adjustment (+100ml per 5000 steps)
    baseWater += (steps / 5000) * 100;

    // Sodium adjustment (+200ml per 1000mg sodium)
    baseWater += (sodiumIntake / 1000) * 200;

    // Round to nearest 100ml
    const targetMl = Math.round(baseWater / 100) * 100;

    // Generate hourly curve (awake hours: 7am - 11pm)
    const hourlyCurve = generateHourlyCurve(targetMl);

    return {
        targetMl,
        factors: {
            weight,
            temperature: Math.round(temperature),
            workoutMinutes,
            steps,
            sodiumIntake,
        },
        hourlyCurve,
        recommendations: generateRecommendations(targetMl),
    };
};

/**
 * Generate expected hydration curve throughout the day
 */
const generateHourlyCurve = (totalTarget) => {
    const curve = [];
    const awakeHours = 16; // 7am to 11pm
    const basePerHour = totalTarget / awakeHours;

    // Weight distribution (more in morning/afternoon, less at night)
    const hourWeights = {
        7: 1.2, 8: 1.3, 9: 1.2, 10: 1.1, 11: 1.0,
        12: 1.3, 13: 1.2, 14: 1.1, 15: 1.0, 16: 1.0,
        17: 1.0, 18: 0.9, 19: 0.8, 20: 0.7, 21: 0.6, 22: 0.5,
    };

    let cumulative = 0;
    for (let hour = 7; hour <= 22; hour++) {
        const weight = hourWeights[hour] || 1.0;
        const expected = Math.round(basePerHour * weight);
        cumulative += expected;

        curve.push({
            hour,
            expected,
            cumulative: Math.min(cumulative, totalTarget),
        });
    }

    return curve;
};

/**
 * Generate hydration recommendations
 */
const generateRecommendations = (targetMl) => {
    const glasses = Math.ceil(targetMl / 250);
    return {
        glasses,
        perHour: Math.round(targetMl / 16), // 16 waking hours
        intervals: {
            every30min: Math.round(targetMl / 32),
            every60min: Math.round(targetMl / 16),
        },
    };
};

/**
 * Calculate hydration score based on timing and amount
 */
const calculateHydrationScore = (consumed, target, logs = []) => {
    // Base score: percentage of target consumed
    let score = Math.min((consumed / target) * 100, 100);

    // Timing bonus: reward consistent drinking throughout day
    if (logs.length > 0) {
        const timingBonus = calculateTimingBonus(logs);
        score = score * 0.8 + timingBonus * 0.2; // 80% amount, 20% timing
    }

    // Penalty for over-hydration (unhealthy)
    if (consumed > target * 1.5) {
        score = Math.max(score - 10, 50);
    }

    return Math.round(score * 10) / 10; // Round to 1 decimal
};

/**
 * Calculate timing bonus based on log distribution
 */
const calculateTimingBonus = (logs) => {
    if (logs.length === 0) return 0;

    // Group logs by hour
    const hourlyLogs = {};
    logs.forEach(log => {
        const hour = new Date(log.timestamp).getHours();
        hourlyLogs[hour] = (hourlyLogs[hour] || 0) + 1;
    });

    // Score based on spread across waking hours (7-22)
    const activeHours = Object.keys(hourlyLogs).filter(h => h >= 7 && h <= 22).length;
    const idealSpread = 8; // Drinking across 8+ hours is ideal

    return Math.min((activeHours / idealSpread) * 100, 100);
};

/**
 * Log water intake and update score
 */
const logWaterIntake = async (userId, amount, mealLog) => {
    const timestamp = new Date();

    // Add to logs array
    if (!mealLog.hydration) {
        mealLog.hydration = {
            logs: [],
            target: 2500,
            consumed: 0,
            score: 0,
        };
    }

    mealLog.hydration.logs.push({
        amount,
        timestamp,
    });

    mealLog.hydration.consumed = (mealLog.hydration.consumed || 0) + amount;

    // Recalculate score
    mealLog.hydration.score = calculateHydrationScore(
        mealLog.hydration.consumed,
        mealLog.hydration.target,
        mealLog.hydration.logs
    );

    await mealLog.save();

    return {
        consumed: mealLog.hydration.consumed,
        target: mealLog.hydration.target,
        score: mealLog.hydration.score,
        percentage: Math.round((mealLog.hydration.consumed / mealLog.hydration.target) * 100),
    };
};

/**
 * Get expected hydration percentage by hour
 */
const getExpectedPercentage = (hour) => {
    if (hour < 7) return 0;
    if (hour >= 22) return 100;

    const awakeHours = hour - 7;
    const totalAwakeHours = 15; // 7am to 10pm

    return Math.round((awakeHours / totalAwakeHours) * 100);
};

/**
 * Get hydration status with real-time data
 */
const getHydrationStatus = async (userId, mealLog) => {
    const target = await calculateDailyTarget(userId);

    const consumed = mealLog?.hydration?.consumed || 0;
    const logs = mealLog?.hydration?.logs || [];
    const score = calculateHydrationScore(consumed, target.targetMl, logs);

    const now = new Date();
    const hour = now.getHours();
    const expectedPercentage = getExpectedPercentage(hour);
    const actualPercentage = Math.round((consumed / target.targetMl) * 100);

    return {
        target: target.targetMl,
        consumed,
        remaining: Math.max(0, target.targetMl - consumed),
        score,
        percentage: actualPercentage,
        expectedPercentage,
        status: getStatusLabel(actualPercentage, expectedPercentage),
        factors: target.factors,
        hourlyCurve: target.hourlyCurve,
        recommendations: target.recommendations,
        logs: logs.slice(-10), // Last 10 entries
    };
};

/**
 * Get status label based on actual vs expected
 */
const getStatusLabel = (actual, expected) => {
    const diff = actual - expected;

    if (diff >= 10) return { label: 'Ahead', color: '#4ade80', icon: '🌊' };
    if (diff >= -10) return { label: 'On Track', color: '#60a5fa', icon: '💧' };
    if (diff >= -25) return { label: 'Behind', color: '#fbbf24', icon: '⚠️' };
    return { label: 'Dehydrated', color: '#f87171', icon: '🔥' };
};

module.exports = {
    calculateDailyTarget,
    calculateHydrationScore,
    logWaterIntake,
    getHydrationStatus,
    getExpectedPercentage,
};
