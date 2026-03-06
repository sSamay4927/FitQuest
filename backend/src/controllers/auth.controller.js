/**
 * Authentication Controller
 * Handles HTTP requests for authentication endpoints
 */

const authService = require('../services/auth.service');
const { asyncHandler } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
    const { username, email, password, characterClass } = req.body;

    const result = await authService.registerUser({
        username,
        email,
        password,
        characterClass,
    });

    // Set refresh token in HTTP-only cookie
    res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: '🎮 Welcome to FIT QUEST, warrior! Your adventure begins now!',
        data: {
            user: result.user,
            accessToken: result.accessToken,
        },
    });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const result = await authService.loginUser(email, password);

    // Set refresh token in HTTP-only cookie
    res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: `⚔️ Welcome back, ${result.user.username}! Ready to continue your quest?`,
        data: {
            user: result.user,
            accessToken: result.accessToken,
        },
    });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res) => {
    await authService.logoutUser(req.user._id);

    // Clear refresh token cookie
    res.cookie('refreshToken', '', {
        httpOnly: true,
        expires: new Date(0),
    });

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: '👋 Quest paused. See you next time, warrior!',
    });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public
 */
const refreshToken = asyncHandler(async (req, res) => {
    // Get refresh token from cookie or body
    const token = req.cookies?.refreshToken || req.body.refreshToken;

    const result = await authService.refreshAccessToken(token);

    // Update refresh token cookie
    res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
            accessToken: result.accessToken,
        },
    });
});

/**
 * @desc    Request password reset
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const result = await authService.forgotPassword(email);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: result.message,
        // Only in development
        ...(process.env.NODE_ENV === 'development' && { resetToken: result.resetToken }),
    });
});

/**
 * @desc    Reset password with token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    const result = await authService.resetPassword(token, password);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: result.message,
    });
});

/**
 * @desc    Change password (logged in user)
 * @route   POST /api/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const result = await authService.changePassword(
        req.user._id,
        currentPassword,
        newPassword
    );

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: result.message,
        data: {
            accessToken: result.accessToken,
        },
    });
});

/**
 * @desc    Get current user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
            user: req.user,
        },
    });
});

module.exports = {
    register,
    login,
    logout,
    refreshToken,
    forgotPassword,
    resetPassword,
    changePassword,
    getMe,
};
