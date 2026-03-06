/**
 * Authentication Service
 * Business logic for user authentication
 */

const crypto = require('crypto');
const User = require('../models/User.model');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    generateResetToken,
} = require('../config/jwt');
const { ApiError } = require('../middleware/error.middleware');
const { HTTP_STATUS, CHARACTER_CLASSES } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Register a new user
 */
const registerUser = async (userData) => {
    const { username, email, password, characterClass } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({
        $or: [{ email: email.toLowerCase() }, { username }],
    });

    if (existingUser) {
        if (existingUser.email === email.toLowerCase()) {
            throw new ApiError('⚔️ A warrior with this email already exists!', HTTP_STATUS.CONFLICT);
        }
        throw new ApiError('⚔️ This username is already taken by another hero!', HTTP_STATUS.CONFLICT);
    }

    // Create new user
    const user = new User({
        username,
        email: email.toLowerCase(),
        password,
    });

    // Initialize retro profile if character class selected
    if (characterClass) {
        user.initializeRetroProfile(characterClass);
    } else {
        // Default to Warrior if no class selected
        user.initializeRetroProfile('Warrior');
    }

    // Add welcome badge
    user.badges.push({
        name: 'New Adventurer',
        icon: '🎮',
        description: 'Started your FIT QUEST journey!',
        earnedAt: new Date(),
    });

    await user.save();

    // Generate tokens
    const accessToken = generateAccessToken({ id: user._id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user._id });

    // Save refresh token to user
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    logger.info(`🎮 New hero registered: ${username}`);

    return {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
    };
};

/**
 * Login user
 */
const loginUser = async (email, password) => {
    // Find user with password field
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
        throw new ApiError('❌ Invalid email or password. Try again, warrior!', HTTP_STATUS.UNAUTHORIZED);
    }

    if (!user.isActive) {
        throw new ApiError('⚔️ Your account has been deactivated.', HTTP_STATUS.UNAUTHORIZED);
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
        throw new ApiError('❌ Invalid email or password. Try again, warrior!', HTTP_STATUS.UNAUTHORIZED);
    }

    // Generate tokens
    const accessToken = generateAccessToken({ id: user._id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user._id });

    // Update user
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    logger.info(`🎮 Hero logged in: ${user.username}`);

    return {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
    };
};

/**
 * Logout user
 */
const logoutUser = async (userId) => {
    await User.findByIdAndUpdate(userId, {
        refreshToken: null,
    });

    logger.info(`🎮 Hero logged out: ${userId}`);
    return { message: '👋 Quest paused. See you next time, warrior!' };
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (refreshToken) => {
    if (!refreshToken) {
        throw new ApiError('🔐 No refresh token provided.', HTTP_STATUS.UNAUTHORIZED);
    }

    try {
        const decoded = verifyRefreshToken(refreshToken);

        const user = await User.findById(decoded.id).select('+refreshToken');

        if (!user || user.refreshToken !== refreshToken) {
            throw new ApiError('🔐 Invalid refresh token.', HTTP_STATUS.UNAUTHORIZED);
        }

        // Generate new tokens
        const newAccessToken = generateAccessToken({ id: user._id, email: user.email });
        const newRefreshToken = generateRefreshToken({ id: user._id });

        // Update stored refresh token
        user.refreshToken = newRefreshToken;
        await user.save();

        return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        };
    } catch (error) {
        throw new ApiError('🔐 Invalid or expired refresh token.', HTTP_STATUS.UNAUTHORIZED);
    }
};

/**
 * Request password reset
 */
const forgotPassword = async (email) => {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        // Don't reveal if email exists
        return { message: '📧 If an account exists, a reset link has been sent.' };
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token and save to user
    user.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');
    user.passwordResetExpire = Date.now() + 60 * 60 * 1000; // 1 hour

    await user.save();

    // In production, send email here
    // For now, return token (remove in production!)
    logger.info(`🔐 Password reset requested for: ${user.email}`);

    return {
        message: '📧 If an account exists, a reset link has been sent.',
        // Only include in development
        ...(process.env.NODE_ENV === 'development' && { resetToken }),
    };
};

/**
 * Reset password with token
 */
const resetPassword = async (resetToken, newPassword) => {
    // Hash the token from URL
    const hashedToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpire: { $gt: Date.now() },
    });

    if (!user) {
        throw new ApiError('🔐 Invalid or expired reset token.', HTTP_STATUS.BAD_REQUEST);
    }

    // Set new password
    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpire = undefined;
    user.refreshToken = null; // Invalidate all sessions

    await user.save();

    logger.info(`🔐 Password reset completed for: ${user.email}`);

    return { message: '✅ Password reset successful! You can now login with your new password.' };
};

/**
 * Change password (when logged in)
 */
const changePassword = async (userId, currentPassword, newPassword) => {
    const user = await User.findById(userId).select('+password');

    if (!user) {
        throw new ApiError('User not found.', HTTP_STATUS.NOT_FOUND);
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
        throw new ApiError('❌ Current password is incorrect.', HTTP_STATUS.BAD_REQUEST);
    }

    // Set new password
    user.password = newPassword;
    user.refreshToken = null; // Invalidate all sessions

    await user.save();

    // Generate new tokens
    const accessToken = generateAccessToken({ id: user._id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user._id });

    user.refreshToken = refreshToken;
    await user.save();

    return {
        message: '✅ Password changed successfully!',
        accessToken,
        refreshToken,
    };
};

/**
 * Remove sensitive fields from user object
 */
const sanitizeUser = (user) => {
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshToken;
    delete userObj.passwordResetToken;
    delete userObj.passwordResetExpire;
    return userObj;
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    forgotPassword,
    resetPassword,
    changePassword,
};
