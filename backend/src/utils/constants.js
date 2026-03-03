/**
 * Application Constants
 * Central location for all constant values used throughout the app
 */

// Fitness levels
const FITNESS_LEVELS = ['beginner', 'intermediate', 'advanced'];

// Primary fitness goals
const FITNESS_GOALS = [
    'weight_loss',
    'muscle_gain',
    'endurance',
    'maintenance',
    'rehabilitation',
];

// Gender options
const GENDERS = ['male', 'female', 'other'];

// Subscription tiers
const SUBSCRIPTION_TIERS = ['free', 'premium', 'coach'];

// Privacy visibility options
const VISIBILITY_OPTIONS = ['public', 'private', 'followers'];

// Workout categories
const WORKOUT_CATEGORIES = [
    'strength',
    'cardio',
    'hiit',
    'yoga',
    'stretching',
    'sports',
    'rehabilitation',
    'crossfit',
];

// Workout difficulty levels
const DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'];

// Equipment types
const EQUIPMENT_TYPES = [
    'none',
    'dumbbells',
    'barbell',
    'kettlebell',
    'resistance_bands',
    'pull_up_bar',
    'bench',
    'cable_machine',
    'cardio_machine',
    'yoga_mat',
    'foam_roller',
];

// Muscle groups
const MUSCLE_GROUPS = [
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'forearms',
    'core',
    'quadriceps',
    'hamstrings',
    'glutes',
    'calves',
    'full_body',
];

// Meal types
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

// --- RETRO GAMING CONSTANTS ---

// Character classes for FIT QUEST
const CHARACTER_CLASSES = [
    {
        name: 'Warrior',
        description: 'Masters of strength training. High STR bonus.',
        baseStats: { STR: 8, DEX: 5, END: 6, VIT: 6 },
        icon: '⚔️',
    },
    {
        name: 'Monk',
        description: 'Balance of body and mind. Yoga and flexibility experts.',
        baseStats: { STR: 5, DEX: 7, END: 6, VIT: 7 },
        icon: '🧘',
    },
    {
        name: 'Ninja',
        description: 'Speed and agility specialists. HIIT and cardio masters.',
        baseStats: { STR: 5, DEX: 8, END: 7, VIT: 5 },
        icon: '🥷',
    },
    {
        name: 'Mage',
        description: 'Masters of endurance and mental fortitude.',
        baseStats: { STR: 4, DEX: 6, END: 8, VIT: 7 },
        icon: '🧙',
    },
];

// XP calculations
const XP_PER_WORKOUT_MINUTE = 10;
const XP_PER_CALORIE_BURNED = 0.5;
const XP_BONUS_STREAK = 50; // Bonus XP per day of streak
const XP_QUEST_COMPLETION_MULTIPLIER = 1.5;

// Level thresholds (XP required to reach each level)
const LEVEL_THRESHOLDS = [
    0, 100, 250, 500, 800, 1200, 1700, 2300, 3000, 3800, // Levels 1-10
    4700, 5700, 6800, 8000, 9300, 10700, 12200, 13800, 15500, 17300, // Levels 11-20
];

// World map locations
const WORLD_LOCATIONS = [
    { id: 'strength_forest', name: 'Strength Forest', unlockLevel: 1, icon: '🌲' },
    { id: 'cardio_canyon', name: 'Cardio Canyon', unlockLevel: 3, icon: '🏜️' },
    { id: 'yoga_valley', name: 'Yoga Valley', unlockLevel: 5, icon: '🏔️' },
    { id: 'nutrition_town', name: 'Nutrition Town', unlockLevel: 7, icon: '🏘️' },
    { id: 'recovery_springs', name: 'Recovery Hot Springs', unlockLevel: 10, icon: '♨️' },
    { id: 'boss_mountain', name: 'Boss Mountain', unlockLevel: 15, icon: '🗻' },
];

// Power-up items
const POWER_UPS = [
    { id: 'protein_potion', name: 'Protein Potion', effect: 'XP +25%', duration: 60, icon: '🧪' },
    { id: 'energy_drink', name: 'Energy Elixir', effect: 'Rest time -30%', duration: 30, icon: '⚡' },
    { id: 'recovery_mushroom', name: 'Recovery Mushroom', effect: 'VIT +2', duration: 120, icon: '🍄' },
    { id: 'star_power', name: 'Star Power', effect: '2x XP', duration: 15, icon: '⭐' },
    { id: 'one_up', name: '1-UP', effect: 'Streak protection', uses: 1, icon: '🍀' },
];

// Badge categories
const BADGE_CATEGORIES = [
    'workout_milestones',
    'streak_achievements',
    'weight_goals',
    'nutrition_tracking',
    'community_engagement',
    'boss_defeats',
    'special_events',
];

// HTTP Status codes
const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_ERROR: 500,
};

module.exports = {
    FITNESS_LEVELS,
    FITNESS_GOALS,
    GENDERS,
    SUBSCRIPTION_TIERS,
    VISIBILITY_OPTIONS,
    WORKOUT_CATEGORIES,
    DIFFICULTY_LEVELS,
    EQUIPMENT_TYPES,
    MUSCLE_GROUPS,
    MEAL_TYPES,
    CHARACTER_CLASSES,
    XP_PER_WORKOUT_MINUTE,
    XP_PER_CALORIE_BURNED,
    XP_BONUS_STREAK,
    XP_QUEST_COMPLETION_MULTIPLIER,
    LEVEL_THRESHOLDS,
    WORLD_LOCATIONS,
    POWER_UPS,
    BADGE_CATEGORIES,
    HTTP_STATUS,
};
