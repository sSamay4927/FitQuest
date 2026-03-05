/**
 * Error Handling Middleware
 * Global error handler with retro-themed messages
 */

const logger = require('../utils/logger');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * Custom API Error class
 */
class ApiError extends Error {
    constructor(message, statusCode, code = null) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Not Found handler
 */
const notFound = (req, res, next) => {
    const error = new ApiError(
        `🗺️ Route not found: ${req.originalUrl}. You've wandered off the map!`,
        HTTP_STATUS.NOT_FOUND,
        'ROUTE_NOT_FOUND'
    );
    next(error);
};

/**
 * Global error handler
 */
const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log error for debugging
    logger.error(`Error: ${err.message}`, {
        stack: err.stack,
        path: req.path,
        method: req.method,
        body: req.body,
        user: req.user?._id,
    });

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        error = new ApiError(
            '🎯 Invalid ID format. The quest item you seek does not exist.',
            HTTP_STATUS.BAD_REQUEST,
            'INVALID_ID'
        );
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0];
        error = new ApiError(
            `⚔️ A warrior with that ${field} already exists! Choose another.`,
            HTTP_STATUS.CONFLICT,
            'DUPLICATE_FIELD'
        );
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((val) => val.message);
        error = new ApiError(
            `📜 Validation failed: ${messages.join('. ')}`,
            HTTP_STATUS.BAD_REQUEST,
            'VALIDATION_ERROR'
        );
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error = new ApiError(
            '🔐 Invalid token. Your quest pass has been tampered with!',
            HTTP_STATUS.UNAUTHORIZED,
            'INVALID_TOKEN'
        );
    }

    if (err.name === 'TokenExpiredError') {
        error = new ApiError(
            '⏰ Token expired. Your quest pass has expired. Login again!',
            HTTP_STATUS.UNAUTHORIZED,
            'TOKEN_EXPIRED'
        );
    }

    // Multer file upload errors
    if (err.name === 'MulterError') {
        let message = '📁 File upload error.';
        if (err.code === 'LIMIT_FILE_SIZE') {
            message = '📁 File too large! Max size is 10MB.';
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            message = '📁 Too many files! Max is 5 files.';
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            message = '📁 Unexpected field in upload.';
        }
        error = new ApiError(message, HTTP_STATUS.BAD_REQUEST, 'FILE_UPLOAD_ERROR');
    }

    // Rate limit error
    if (err.status === 429) {
        error = new ApiError(
            '🛑 Too many requests! Take a rest break, warrior.',
            HTTP_STATUS.TOO_MANY_REQUESTS,
            'RATE_LIMITED'
        );
    }

    // Default error response
    const statusCode = error.statusCode || HTTP_STATUS.INTERNAL_ERROR;
    const response = {
        success: false,
        error: error.message || '💀 GAME OVER! Something went wrong on the server.',
        code: error.code || 'SERVER_ERROR',
    };

    // Include stack trace in development
    if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

/**
 * Async handler wrapper to catch errors in async functions
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
    ApiError,
    notFound,
    errorHandler,
    asyncHandler,
};
