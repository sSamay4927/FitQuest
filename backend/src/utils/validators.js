/**
 * Joi Validation Schemas
 * Centralized validation rules for all API inputs
 */

const Joi = require('joi');
const { FITNESS_LEVELS, FITNESS_GOALS, GENDERS, CHARACTER_CLASSES } = require('./constants');

// Common validation patterns
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
const usernamePattern = /^[a-zA-Z0-9_]{3,20}$/;

// --- AUTH VALIDATION SCHEMAS ---

const registerSchema = Joi.object({
    username: Joi.string()
        .pattern(usernamePattern)
        .required()
        .messages({
            'string.pattern.base': 'Username must be 3-20 characters with only letters, numbers, and underscores',
            'any.required': 'Username is required',
        }),
    email: Joi.string()
        .email()
        .required()
        .messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'Email is required',
        }),
    password: Joi.string()
        .pattern(passwordPattern)
        .required()
        .messages({
            'string.pattern.base': 'Password must be at least 8 characters with uppercase, lowercase, and number',
            'any.required': 'Password is required',
        }),
    confirmPassword: Joi.string()
        .valid(Joi.ref('password'))
        .messages({
            'any.only': 'Passwords must match',
        }),
    // Optional character selection during registration
    characterClass: Joi.string()
        .valid(...CHARACTER_CLASSES.map((c) => c.name))
        .optional(),
});

const loginSchema = Joi.object({
    email: Joi.string()
        .email()
        .required()
        .messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'Email is required',
        }),
    password: Joi.string()
        .required()
        .messages({
            'any.required': 'Password is required',
        }),
});

const forgotPasswordSchema = Joi.object({
    email: Joi.string()
        .email()
        .required()
        .messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'Email is required',
        }),
});

const resetPasswordSchema = Joi.object({
    password: Joi.string()
        .pattern(passwordPattern)
        .required()
        .messages({
            'string.pattern.base': 'Password must be at least 8 characters with uppercase, lowercase, and number',
            'any.required': 'Password is required',
        }),
    confirmPassword: Joi.string()
        .valid(Joi.ref('password'))
        .required()
        .messages({
            'any.only': 'Passwords must match',
        }),
});

// --- USER VALIDATION SCHEMAS ---

const updateProfileSchema = Joi.object({
    firstName: Joi.string().max(50).optional(),
    lastName: Joi.string().max(50).optional(),
    dateOfBirth: Joi.date().max('now').optional(),
    gender: Joi.string()
        .valid(...GENDERS)
        .optional(),
    fitnessLevel: Joi.string()
        .valid(...FITNESS_LEVELS)
        .optional(),
    primaryGoal: Joi.string()
        .valid(...FITNESS_GOALS)
        .optional(),
    preferredWorkoutTypes: Joi.array().items(Joi.string()).optional(),
    workoutDays: Joi.array()
        .items(Joi.number().min(0).max(6))
        .optional(),
    dailyCalorieTarget: Joi.number().min(1000).max(10000).optional(),
    macroSplit: Joi.object({
        protein: Joi.number().min(0).max(100),
        carbs: Joi.number().min(0).max(100),
        fats: Joi.number().min(0).max(100),
    }).optional(),
});

const bodyMetricsSchema = Joi.object({
    weight: Joi.number().min(20).max(500).optional(), // kg
    height: Joi.number().min(50).max(300).optional(), // cm
    bodyFat: Joi.number().min(1).max(70).optional(),
    muscleMass: Joi.number().min(10).max(200).optional(),
    measurements: Joi.object({
        chest: Joi.number().min(20).max(200).optional(),
        waist: Joi.number().min(20).max(200).optional(),
        hips: Joi.number().min(20).max(200).optional(),
        arms: Joi.number().min(10).max(80).optional(),
        thighs: Joi.number().min(20).max(100).optional(),
    }).optional(),
});

// --- WORKOUT VALIDATION SCHEMAS ---

const createWorkoutSchema = Joi.object({
    name: Joi.string().min(3).max(100).required(),
    description: Joi.string().max(500).optional(),
    category: Joi.string().required(),
    difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced', 'expert').required(),
    estimatedDuration: Joi.number().min(5).max(180).required(),
    equipment: Joi.array().items(Joi.string()).optional(),
    exercises: Joi.array()
        .items(
            Joi.object({
                exercise: Joi.string().required(), // Exercise ID
                sets: Joi.number().min(1).max(20).required(),
                reps: Joi.number().min(1).max(100).optional(),
                duration: Joi.number().min(1).max(3600).optional(), // seconds
                restBetweenSets: Joi.number().min(0).max(300).optional(),
                notes: Joi.string().max(200).optional(),
            })
        )
        .min(1)
        .required(),
    isPublic: Joi.boolean().default(false),
});

const logWorkoutSchema = Joi.object({
    workoutId: Joi.string().required(),
    duration: Joi.number().min(1).required(), // minutes
    exercisesPerformed: Joi.array()
        .items(
            Joi.object({
                exerciseId: Joi.string().required(),
                sets: Joi.array()
                    .items(
                        Joi.object({
                            reps: Joi.number().min(0).optional(),
                            weight: Joi.number().min(0).optional(),
                            duration: Joi.number().min(0).optional(),
                            completed: Joi.boolean().default(true),
                        })
                    )
                    .required(),
            })
        )
        .required(),
    caloriesBurned: Joi.number().min(0).optional(),
    notes: Joi.string().max(500).optional(),
    rating: Joi.number().min(1).max(5).optional(),
});

// --- PAGINATION SCHEMA ---

const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sort: Joi.string().optional(),
    order: Joi.string().valid('asc', 'desc').default('desc'),
});

module.exports = {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    updateProfileSchema,
    bodyMetricsSchema,
    createWorkoutSchema,
    logWorkoutSchema,
    paginationSchema,
};
