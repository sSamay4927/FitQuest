/**
 * Helper Utility Functions
 * Common utilities used throughout the application
 */

const { LEVEL_THRESHOLDS, XP_PER_WORKOUT_MINUTE, XP_PER_CALORIE_BURNED } = require('./constants');

/**
 * Calculate user level based on total XP
 * @param {number} xp - Total experience points
 * @returns {Object} Level info { level, xpToNextLevel, xpProgress }
 */
const calculateLevel = (xp) => {
    let level = 1;

    for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
        if (xp >= LEVEL_THRESHOLDS[i]) {
            level = i + 1;
        } else {
            break;
        }
    }

    const currentLevelXP = LEVEL_THRESHOLDS[level - 1] || 0;
    const nextLevelXP = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] * 1.5;
    const xpProgress = xp - currentLevelXP;
    const xpToNextLevel = nextLevelXP - currentLevelXP;

    return {
        level,
        xpProgress,
        xpToNextLevel,
        progressPercent: Math.round((xpProgress / xpToNextLevel) * 100),
    };
};

/**
 * Calculate XP earned from a workout
 * @param {number} duration - Workout duration in minutes
 * @param {number} caloriesBurned - Estimated calories burned
 * @param {number} multiplier - XP multiplier (from power-ups)
 * @returns {number} Total XP earned
 */
const calculateWorkoutXP = (duration, caloriesBurned = 0, multiplier = 1) => {
    const baseXP = duration * XP_PER_WORKOUT_MINUTE;
    const calorieXP = caloriesBurned * XP_PER_CALORIE_BURNED;
    return Math.round((baseXP + calorieXP) * multiplier);
};

/**
 * Calculate BMI from weight and height
 * @param {number} weightKg - Weight in kilograms
 * @param {number} heightCm - Height in centimeters
 * @returns {number} BMI value
 */
const calculateBMI = (weightKg, heightCm) => {
    if (!weightKg || !heightCm) return null;
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
};

/**
 * Calculate daily calorie target based on user metrics and goals
 * @param {Object} user - User object with metrics
 * @returns {number} Daily calorie target
 */
const calculateDailyCalories = (user) => {
    const { gender, dateOfBirth, bodyMetrics, primaryGoal, fitnessLevel } = user;

    // Get latest body metrics
    const latestMetrics = bodyMetrics?.[bodyMetrics.length - 1];
    if (!latestMetrics?.weight || !latestMetrics?.height) {
        return 2000; // Default
    }

    const weight = latestMetrics.weight;
    const height = latestMetrics.height;

    // Calculate age
    const age = dateOfBirth
        ? Math.floor((Date.now() - new Date(dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        : 30;

    // Mifflin-St Jeor Equation for BMR
    let bmr;
    if (gender === 'male') {
        bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // Activity multiplier based on fitness level
    const activityMultipliers = {
        beginner: 1.375,
        intermediate: 1.55,
        advanced: 1.725,
    };
    const multiplier = activityMultipliers[fitnessLevel] || 1.55;

    let tdee = bmr * multiplier;

    // Adjust based on goal
    switch (primaryGoal) {
        case 'weight_loss':
            tdee -= 500;
            break;
        case 'muscle_gain':
            tdee += 300;
            break;
        default:
            break;
    }

    return Math.round(tdee);
};

/**
 * Generate a workout streak message (retro style)
 * @param {number} streak - Current streak count
 * @returns {string} Motivational message
 */
const getStreakMessage = (streak) => {
    const messages = {
        1: '🔥 Quest begun! Day 1 of your journey!',
        3: '⚔️ Warrior spirit awakens! 3-day streak!',
        7: '🏆 One week strong! Level up imminent!',
        14: '🌟 Two weeks of glory! You are unstoppable!',
        30: '👑 LEGENDARY! 30-day champion!',
        60: '💎 MYTHIC STATUS! 60 days of dedication!',
        100: '🎮 GAME MASTER! 100-day legend achieved!',
    };

    // Find the highest milestone reached
    const milestones = Object.keys(messages).map(Number).sort((a, b) => b - a);
    for (const milestone of milestones) {
        if (streak >= milestone) {
            return messages[milestone];
        }
    }
    return '🎯 Start your streak today!';
};

/**
 * Format duration from minutes to readable string
 * @param {number} minutes - Duration in minutes
 * @returns {string} Formatted duration (e.g., "1h 30m")
 */
const formatDuration = (minutes) => {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
};

/**
 * Capitalize first letter of a string
 * @param {string} str - Input string
 * @returns {string} Capitalized string
 */
const capitalize = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Generate a random quest reward XP within a range
 * @param {number} min - Minimum XP
 * @param {number} max - Maximum XP
 * @returns {number} Random XP value
 */
const randomQuestXP = (min = 50, max = 200) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Sanitize user input to prevent XSS
 * @param {string} input - User input string
 * @returns {string} Sanitized string
 */
const sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;
    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
};

module.exports = {
    calculateLevel,
    calculateWorkoutXP,
    calculateBMI,
    calculateDailyCalories,
    getStreakMessage,
    formatDuration,
    capitalize,
    randomQuestXP,
    sanitizeInput,
};
