/**
 * User Controller
 * HTTP request handlers for user management
 */

const userService = require('../services/user.service');
const { asyncHandler } = require('../middleware/error.middleware');

const userController = {
    /**
     * Get current user profile
     * GET /api/users/me
     */
    getMe: asyncHandler(async (req, res) => {
        const user = await userService.getProfile(req.user._id);
        res.json({
            success: true,
            data: { user },
        });
    }),

    /**
     * Get user by ID
     * GET /api/users/:id
     */
    getUserById: asyncHandler(async (req, res) => {
        const user = await userService.getProfile(req.params.id);
        res.json({
            success: true,
            data: { user },
        });
    }),

    /**
     * Update current user profile
     * PATCH /api/users/me
     */
    updateProfile: asyncHandler(async (req, res) => {
        const user = await userService.updateProfile(req.user._id, req.body);
        res.json({
            success: true,
            message: '⚔️ Profile updated successfully!',
            data: { user },
        });
    }),

    /**
     * Update avatar
     * POST /api/users/me/avatar
     */
    updateAvatar: asyncHandler(async (req, res) => {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No image file provided!',
            });
        }

        const result = await userService.updateAvatar(req.user._id, req.file);
        res.json({
            success: true,
            message: result.message,
            data: { avatar: result.avatar },
        });
    }),

    /**
     * Update character class
     * PATCH /api/users/me/class
     */
    updateCharacterClass: asyncHandler(async (req, res) => {
        const { characterClass } = req.body;
        const result = await userService.updateCharacterClass(req.user._id, characterClass);
        res.json({
            success: true,
            message: result.message,
            data: { retroProfile: result.retroProfile },
        });
    }),

    /**
     * Get user stats
     * GET /api/users/me/stats
     */
    getMyStats: asyncHandler(async (req, res) => {
        const stats = await userService.getStats(req.user._id);
        res.json({
            success: true,
            data: { stats },
        });
    }),

    /**
     * Get leaderboard
     * GET /api/users/leaderboard
     */
    getLeaderboard: asyncHandler(async (req, res) => {
        const { type = 'xp', limit = 10 } = req.query;
        const leaderboard = await userService.getLeaderboard(type, parseInt(limit));
        res.json({
            success: true,
            data: { leaderboard },
        });
    }),
};

module.exports = userController;
