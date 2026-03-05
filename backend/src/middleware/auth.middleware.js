/**
 * Authentication Middleware
 * JWT verification and route protection
 */

const { verifyAccessToken } = require('../config/jwt');
const User = require('../models/User.model');
const logger = require('../utils/logger');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * Protect routes - Verify JWT token
 */
const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in Authorization header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // Check for token in cookies (optional)
        if (!token && req.cookies?.accessToken) {
            token = req.cookies.accessToken;
        }

        if (!token) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                error: '🛡️ Access denied! No quest token found. Please login to continue your adventure.',
            });
        }

        try {
            // Verify token
            const decoded = verifyAccessToken(token);

            // Get user from token
            const user = await User.findById(decoded.id).select('-password');

            if (!user) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    error: '🎮 Hero not found! Your character may have been deleted.',
                });
            }

            if (!user.isActive) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    error: '⚔️ Your account has been deactivated. Contact support to resume your quest.',
                });
            }

            // Attach user to request
            req.user = user;
            next();
        } catch (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    error: '⏰ Your session has expired! Please login again to continue.',
                    code: 'TOKEN_EXPIRED',
                });
            }

            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                error: '❌ Invalid token. Please login again.',
            });
        }
    } catch (error) {
        logger.error(`Auth middleware error: ${error.message}`);
        return res.status(HTTP_STATUS.INTERNAL_ERROR).json({
            success: false,
            error: '💀 Server error during authentication.',
        });
    }
};

/**
 * Optional auth - Attach user if token exists, but don't require it
 */
const optionalAuth = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (token) {
            try {
                const decoded = verifyAccessToken(token);
                const user = await User.findById(decoded.id).select('-password');
                if (user && user.isActive) {
                    req.user = user;
                }
            } catch (err) {
                // Token invalid, but that's okay for optional auth
            }
        }

        next();
    } catch (error) {
        next();
    }
};

/**
 * Restrict to specific subscription tiers
 */
const restrictTo = (...tiers) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                error: '🛡️ Authentication required.',
            });
        }

        const userTier = req.user.subscription?.tier || 'free';

        if (!tiers.includes(userTier)) {
            return res.status(HTTP_STATUS.FORBIDDEN).json({
                success: false,
                error: `🎮 This feature requires a ${tiers.join(' or ')} subscription. Upgrade to unlock!`,
                requiredTiers: tiers,
                currentTier: userTier,
            });
        }

        next();
    };
};

/**
 * Restrict to specific user roles (for admin features)
 */
const restrictToRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                error: '🛡️ Authentication required.',
            });
        }

        const userRole = req.user.role || 'user';

        if (!roles.includes(userRole)) {
            return res.status(HTTP_STATUS.FORBIDDEN).json({
                success: false,
                error: '🚫 You do not have permission to perform this action.',
            });
        }

        next();
    };
};

/**
 * Check if user owns the resource
 */
const checkOwnership = (resourceField = 'user') => {
    return (req, res, next) => {
        // This will be populated by the controller after fetching the resource
        if (req.resource && req.resource[resourceField]) {
            const ownerId = req.resource[resourceField].toString();
            const userId = req.user._id.toString();

            if (ownerId !== userId) {
                return res.status(HTTP_STATUS.FORBIDDEN).json({
                    success: false,
                    error: '🚫 You can only modify your own resources.',
                });
            }
        }

        next();
    };
};

module.exports = {
    protect,
    optionalAuth,
    restrictTo,
    restrictToRoles,
    checkOwnership,
};
