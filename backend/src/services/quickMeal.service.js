/**
 * Quick Meal Service
 * Tiered food logging with AI expansion
 */

const Food = require('../models/Food.model');
const { ApiError } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');
const logger = require('../utils/logger');

// Portion size multipliers
const PORTION_SIZES = {
    S: 0.5,  // Small
    M: 1.0,  // Medium (standard)
    L: 1.5,  // Large
    XL: 2.0, // Extra Large
};

// Base macro estimates by dominant type and meal
const MACRO_ESTIMATES = {
    breakfast: {
        protein: { calories: 350, protein: 25, carbs: 30, fat: 12 },
        carb: { calories: 400, protein: 10, carbs: 65, fat: 10 },
        fat: { calories: 450, protein: 15, carbs: 35, fat: 25 },
        balanced: { calories: 380, protein: 18, carbs: 45, fat: 15 },
    },
    lunch: {
        protein: { calories: 500, protein: 40, carbs: 35, fat: 18 },
        carb: { calories: 550, protein: 15, carbs: 80, fat: 12 },
        fat: { calories: 600, protein: 20, carbs: 40, fat: 35 },
        balanced: { calories: 520, protein: 28, carbs: 55, fat: 20 },
    },
    dinner: {
        protein: { calories: 550, protein: 45, carbs: 30, fat: 20 },
        carb: { calories: 600, protein: 18, carbs: 85, fat: 15 },
        fat: { calories: 650, protein: 25, carbs: 45, fat: 38 },
        balanced: { calories: 580, protein: 32, carbs: 60, fat: 22 },
    },
    snack: {
        protein: { calories: 200, protein: 20, carbs: 10, fat: 8 },
        carb: { calories: 180, protein: 4, carbs: 35, fat: 5 },
        fat: { calories: 220, protein: 6, carbs: 15, fat: 15 },
        balanced: { calories: 190, protein: 10, carbs: 22, fat: 8 },
    },
};

// Anti-cheat limits per meal
const MEAL_LIMITS = {
    maxCalories: 1500,
    maxProtein: 80,
    maxCarbs: 150,
    maxFat: 70,
    minTimeBetweenMeals: 30, // minutes
};

/**
 * Tier 1: Quick log a meal (5 seconds)
 */
const quickLogMeal = async (mealData) => {
    const {
        mealType,
        dominantMacro,
        portionSize = 'M',
        userId,
    } = mealData;

    // Validate inputs
    if (!['breakfast', 'lunch', 'dinner', 'snack'].includes(mealType)) {
        throw new ApiError('Invalid meal type', HTTP_STATUS.BAD_REQUEST);
    }

    if (!['protein', 'carb', 'fat', 'balanced'].includes(dominantMacro)) {
        throw new ApiError('Invalid macro type', HTTP_STATUS.BAD_REQUEST);
    }

    // Get base estimates
    const baseEstimates = MACRO_ESTIMATES[mealType][dominantMacro];
    const portionMultiplier = PORTION_SIZES[portionSize] || 1.0;

    // Calculate estimated macros
    const estimated = {
        calories: Math.round(baseEstimates.calories * portionMultiplier),
        protein: Math.round(baseEstimates.protein * portionMultiplier),
        carbs: Math.round(baseEstimates.carbs * portionMultiplier),
        fat: Math.round(baseEstimates.fat * portionMultiplier),
    };

    // Validate against limits
    validateMealLimits(estimated);

    return {
        mealType,
        dominantMacro,
        portionSize,
        estimated,
        confidence: 0.7, // 70% confidence for quick logs
        source: 'quick_log',
        timestamp: new Date(),
    };
};

/**
 * Tier 2: AI-expanded meal estimation
 */
const aiExpandMeal = async (quickLog, userHistory = []) => {
    const { mealType, dominantMacro, portionSize, timestamp } = quickLog;

    // Get time-based adjustments
    const hour = new Date(timestamp).getHours();
    let timeAdjustment = 1.0;

    // People eat more at certain times
    if (hour >= 12 && hour <= 14) timeAdjustment = 1.1; // Lunch tends to be bigger
    if (hour >= 18 && hour <= 20) timeAdjustment = 1.15; // Dinner is usually largest

    // Get user pattern adjustments
    let patternAdjustment = 1.0;
    if (userHistory.length > 0) {
        const similarMeals = userHistory.filter(m =>
            m.mealType === mealType &&
            m.dominantMacro === dominantMacro
        );

        if (similarMeals.length >= 3) {
            // Average of their actual vs estimated
            const avgRatio = similarMeals.reduce((sum, m) => {
                return sum + (m.actualCalories || m.estimated.calories) / m.estimated.calories;
            }, 0) / similarMeals.length;

            patternAdjustment = avgRatio;
        }
    }

    // Apply adjustments
    const baseEstimates = MACRO_ESTIMATES[mealType][dominantMacro];
    const portionMultiplier = PORTION_SIZES[portionSize] || 1.0;
    const totalMultiplier = portionMultiplier * timeAdjustment * patternAdjustment;

    const aiEstimated = {
        calories: Math.round(baseEstimates.calories * totalMultiplier),
        protein: Math.round(baseEstimates.protein * totalMultiplier),
        carbs: Math.round(baseEstimates.carbs * totalMultiplier),
        fat: Math.round(baseEstimates.fat * totalMultiplier),
    };

    // Calculate confidence based on data
    let confidence = 0.7;
    if (userHistory.length >= 5) confidence += 0.1;
    if (userHistory.length >= 10) confidence += 0.1;
    confidence = Math.min(confidence, 0.95);

    return {
        ...quickLog,
        estimated: aiEstimated,
        confidence,
        adjustments: {
            time: timeAdjustment,
            pattern: patternAdjustment,
        },
        source: 'ai_expanded',
    };
};

/**
 * Validate meal against anti-cheat limits
 */
const validateMealLimits = (macros) => {
    if (macros.calories > MEAL_LIMITS.maxCalories) {
        throw new ApiError(`Calories exceed max of ${MEAL_LIMITS.maxCalories}`, HTTP_STATUS.BAD_REQUEST);
    }
    if (macros.protein > MEAL_LIMITS.maxProtein) {
        throw new ApiError(`Protein exceeds max of ${MEAL_LIMITS.maxProtein}g`, HTTP_STATUS.BAD_REQUEST);
    }
    if (macros.carbs > MEAL_LIMITS.maxCarbs) {
        throw new ApiError(`Carbs exceed max of ${MEAL_LIMITS.maxCarbs}g`, HTTP_STATUS.BAD_REQUEST);
    }
    if (macros.fat > MEAL_LIMITS.maxFat) {
        throw new ApiError(`Fat exceeds max of ${MEAL_LIMITS.maxFat}g`, HTTP_STATUS.BAD_REQUEST);
    }

    return true;
};

/**
 * Check for anomalous logging patterns
 */
const detectAnomalies = async (userId, newLog, existingLogs) => {
    const anomalies = [];
    const todayLogs = existingLogs.filter(log =>
        new Date(log.timestamp).toDateString() === new Date().toDateString()
    );

    // Check meal frequency
    const sameMealToday = todayLogs.filter(l => l.mealType === newLog.mealType);
    if (sameMealToday.length >= 2) {
        anomalies.push({
            type: 'frequency',
            message: `Already logged ${sameMealToday.length} ${newLog.mealType} today`,
            severity: 'warning',
        });
    }

    // Check time between meals
    if (todayLogs.length > 0) {
        const lastLog = todayLogs[todayLogs.length - 1];
        const timeDiff = (new Date() - new Date(lastLog.timestamp)) / 60000; // minutes

        if (timeDiff < MEAL_LIMITS.minTimeBetweenMeals) {
            anomalies.push({
                type: 'timing',
                message: `Only ${Math.round(timeDiff)} mins since last meal`,
                severity: 'warning',
            });
        }
    }

    // Check daily totals
    const dailyCalories = todayLogs.reduce((sum, l) => sum + (l.estimated?.calories || 0), 0);
    if (dailyCalories + newLog.estimated.calories > 5000) {
        anomalies.push({
            type: 'total',
            message: 'Daily calories would exceed 5000',
            severity: 'error',
        });
    }

    return anomalies;
};

/**
 * Correct AI estimation with actual values
 */
const correctEstimation = async (logId, actualValues, userId) => {
    // This feedback improves future AI estimations
    logger.info(`User ${userId} corrected log ${logId}: ${JSON.stringify(actualValues)}`);

    return {
        logId,
        corrected: true,
        newValues: actualValues,
    };
};

module.exports = {
    quickLogMeal,
    aiExpandMeal,
    validateMealLimits,
    detectAnomalies,
    correctEstimation,
    PORTION_SIZES,
    MACRO_ESTIMATES,
    MEAL_LIMITS,
};
