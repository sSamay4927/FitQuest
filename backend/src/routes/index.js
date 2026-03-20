/**
 * API Routes Index
 * Centralized route mounting
 */

const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const workoutRoutes = require('./workout.routes');
const workoutLogRoutes = require('./workoutLog.routes');
const exerciseRoutes = require('./exercise.routes');
const nutritionRoutes = require('./nutrition.routes');
const communityRoutes = require('./community.routes');
const paymentRoutes = require('./payment.routes');
const challengeRoutes = require('./challenge.routes');
const leagueRoutes = require('./league.routes');
const foodTemplateRoutes = require('./foodTemplate.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/workouts', workoutRoutes);
router.use('/workout-logs', workoutLogRoutes);
router.use('/exercises', exerciseRoutes);
router.use('/nutrition', nutritionRoutes);
router.use('/community', communityRoutes);
router.use('/payments', paymentRoutes);
router.use('/challenges', challengeRoutes);
router.use('/leagues', leagueRoutes);
router.use('/food-templates', foodTemplateRoutes);

// API info endpoint
router.get('/', (req, res) => {
    res.json({
        success: true,
        message: '⚔️ Welcome to FIT QUEST API v2.0!',
        version: '2.0.0',
        features: ['real-time', 'challenges', 'leagues'],
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            workouts: '/api/workouts',
            workoutLogs: '/api/workout-logs',
            exercises: '/api/exercises',
            nutrition: '/api/nutrition',
            community: '/api/community',
            payments: '/api/payments',
            challenges: '/api/challenges',
            leagues: '/api/leagues',
        },
    });
});

module.exports = router;
